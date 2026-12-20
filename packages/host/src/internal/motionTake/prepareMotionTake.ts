import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import type {
  IAutoMovieConstraintError,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieResult,
} from "@automovie/interface";
import { realpath } from "node:fs/promises";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import type { IMotionTakeArtifact } from "./IMotionTakeArtifact";
import type { IMotionTakeSelection } from "./IMotionTakeSelection";
import type { IMotionTakeSourceRecord } from "./IMotionTakeSourceRecord";
import type { IPreparedMotionTake } from "./IPreparedMotionTake";
import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";
import { motionTakeConstraint } from "./motionTakeConstraint";
import { readMotionTakeArtifact } from "./readMotionTakeArtifact";
import { readMotionTakeSource } from "./readMotionTakeSource";
import { resolveMotionTakeCut } from "./resolveMotionTakeCut";

/**
 * Admit the take an open, save or branch would replay, before any Human
 * runtime is built: read the saved artifact and the branch's original,
 * rebuild and measure each trusted source, check the lineage and the cut
 * placement, and admit the current artifact against the saved one.
 *
 * @param props The production root, source, artifact and optional creation.
 * @returns The resolved root, the admitted take, its source and cut, and for a
 *   branch the original's source and cut.
 * @throws {Error} When provenance, lineage, mode or anchor checks refuse.
 */
export async function prepareMotionTake(
  props: AutoMovieHostMotionTake.IOpenInput,
): Promise<
  IAutoMovieResult<
    IPreparedMotionTake,
    IAutoMovieConstraintError | IAutoMovieCompilerMotion.IFinding,
    AutoMovieHostMotionTake.IOpenFallback | null
  >
> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return await prepare(compiler, props);
  } finally {
    compiler.close();
  }
}

async function prepare(
  compiler: AutoMovieCompiler,
  props: AutoMovieHostMotionTake.IOpenInput,
): ReturnType<typeof prepareMotionTake> {
  const root: string = await realpath(props.root);
  const current: AutoMovieCompiler = compiler.open(props.source);
  const artifact: IMotionTakeArtifact | undefined = props.create === undefined
    ? await readMotionTakeArtifact(root, props.artifact, current.film)
    : undefined;
  const saved: IAutoMovieMotionTake | undefined = artifact?.take;
  const { recipe, provenance }: IMotionTakeSourceRecord =
    await readMotionTakeSource(root, props.source, saved);
  const warnings: (IAutoMovieConstraintError | IAutoMovieCompilerMotion.IFinding)[] = [];
  if (
    props.create &&
    (props.create.mode === "branch") !== (recipe.branch !== undefined)
  )
    return refuse(
      "$input.create.mode",
      { mode: props.create.mode, isBranchSource: recipe.branch !== undefined },
      "The creation mode matches the selected source module.",
      "take-provenance: select the matching original or branch source module",
      "Use a source module authored for this creation mode.",
    );

  let parent: IAutoMovieHostMotionTakeSource | undefined;
  let parentCut: IResolvedMotionTakeCut | undefined;
  let originalRequest: IAutoMovieCompilerFilm.ITake | undefined;
  let previous: AutoMovieCompiler | undefined;
  if (recipe.branch) {
    previous = compiler.open(recipe.branch.source);
    const original: IMotionTakeArtifact =
      await readMotionTakeArtifact(root, recipe.branch.artifact, previous.film);
    const originalInputs: IMotionTakeSourceRecord = await readMotionTakeSource(
      root,
      recipe.branch.source,
      original.take,
    );
    parent = originalInputs.recipe;
    const originalCut: IAutoMovieResult<
      IResolvedMotionTakeCut,
      IAutoMovieCompilerFinding,
      AutoMovieHostMotionTake.ICutTimeline | null
    > = resolveMotionTakeCut(previous, parent, original.take.anchor);
    if (!originalCut.success)
      return {
        ...originalCut,
        value: originalCut.value === null ? null : { cut: originalCut.value },
      };
    warnings.push(...(originalCut.warnings ?? []));
    parentCut = originalCut.value;
    originalRequest = {
      production: parentCut.production,
      productionId: parent.production,
      take: parent.take,
      source: { module: recipe.branch.source, export: "createMotionTakeSource" },
      provenance: originalInputs.provenance,
      artifact: original.bytes,
      file: { path: recipe.branch.artifact, sha256: original.sha256 },
    };
  }

  const parentAnchor: IAutoMovieMotionTakeAnchor | undefined =
    parentCut?.anchor;
  const selection: IMotionTakeSelection | undefined =
    parentAnchor ??
    saved?.anchor ??
    (props.create?.mode === "save" ? props.create : undefined);
  if (selection === undefined)
    return refuse(
      "$input.create.outputSeconds",
      null,
      "An explicit output time or a verified saved anchor.",
      "take-anchor: missing selected output time",
      "Select an output second or reopen an existing take.",
    );
  const resolved: IAutoMovieResult<
    IResolvedMotionTakeCut,
    IAutoMovieCompilerFinding,
    AutoMovieHostMotionTake.ICutTimeline | null
  > = resolveMotionTakeCut(current, recipe, selection);
  warnings.push(...(resolved.warnings ?? []));
  if (!resolved.success) {
    const admitted: AutoMovieHostMotionTake.ICutTimeline | undefined =
      resolved.value ?? parentCut;
    return {
      ...resolved,
      value: admitted === undefined ? null : { cut: admitted },
      ...(warnings.length !== 0 ? { warnings } : {}),
    };
  }
  const cut: IResolvedMotionTakeCut = resolved.value;
  const identity: IAutoMovieCompilerFilm.IIdentity = {
    production: cut.production,
    productionId: recipe.production,
    take: recipe.take,
    source: { module: props.source, export: "createMotionTakeSource" },
    provenance,
  };
  const admitted: ReturnType<IAutoMovieCompilerFilm["save"]> =
    originalRequest !== undefined
      ? current.film.branch({
          ...identity,
          parent: originalRequest,
          join: cut.occurrence,
          ...(artifact === undefined ? {} : { saved: artifact.bytes }),
        })
      : artifact === undefined
        ? current.film.save({ ...identity, anchor: cut.occurrence })
        : current.film.admit({
            ...identity,
            artifact: artifact.bytes,
            file: { path: props.artifact, sha256: artifact.sha256 },
          });
  warnings.push(...(admitted.warnings ?? []));
  if (!admitted.success) return { ...admitted, value: { cut }, warnings };
  let continuation: IAutoMovieCompilerMotion.IBranch | undefined;
  if (recipe.branch?.edit && parentCut && previous) {
    const source = parentCut.production.performance(parentCut.occurrence.entryId);
    warnings.push(...(source.warnings ?? []));
    if (!source.success) return { ...source, value: { cut: parentCut }, warnings };
    const joined = previous.motion.branch(source.value, {
      ...recipe.branch.edit,
      savedSecond: parentCut.occurrence.filmSecond,
    });
    warnings.push(...(joined.warnings ?? []));
    if (!joined.success)
      return {
        ...joined,
        value: { cut: parentCut, ...(joined.value ? { original: joined.value } : {}) },
        warnings,
      };
    continuation = joined.value;
  }
  const take: IAutoMovieMotionTake = admitted.value;
  return {
    success: true,
    value: {
      root,
      take,
      recipe,
      cut,
      ...(continuation ? { continuation } : {}),
      ...(parent === undefined ? {} : { parent }),
      ...(parentCut === undefined ? {} : { parentCut }),
    },
    ...(warnings.length !== 0 ? { warnings } : {}),
  };

  function refuse(
    path: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError | IAutoMovieCompilerMotion.IFinding> {
    return {
      success: false,
      value: null,
      errors: [motionTakeConstraint(path, value, expected, reason, fix)],
      ...(warnings.length !== 0 ? { warnings } : {}),
    };
  }
}
