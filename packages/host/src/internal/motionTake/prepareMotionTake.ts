import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotion,
  IAutoMovieConstraintError,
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
import { continueStagedTake } from "./continueStagedTake";
import { motionTakeConstraint } from "./motionTakeConstraint";
import { readMotionTakeArtifact } from "./readMotionTakeArtifact";
import { readMotionTakeSource } from "./readMotionTakeSource";
import { resolveMotionTakeCut } from "./resolveMotionTakeCut";

/**
 * Admit the take an open, save or branch would replay, before any
 * runtime is built: read the saved artifact and the branch's original,
 * rebuild and measure each trusted source, check the lineage and the cut
 * placement, and admit the current artifact against the saved one.
 *
 * A saved take whose inputs changed is still opened. It is played as the source
 * builds it today, and a warning names each difference. A new take is refused
 * where its record would state what is not so.
 *
 * @param props The production root, source, artifact and optional creation.
 * @returns The resolved root, the admitted take, its source and cut, and for a
 *   branch the original's source and cut.
 * @throws {Error} When a source or an artifact cannot be read or built.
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
  const { source, recipe, provenance, changes }: IMotionTakeSourceRecord =
    await readMotionTakeSource(root, props.source, saved);
  const warnings: (IAutoMovieConstraintError | IAutoMovieCompilerMotion.IFinding)[] = [
    ...changes,
  ];
  if (props.create?.mode === "branch" && recipe.branch === undefined)
    return refuse(
      "$input.create.mode",
      props.create.mode,
      "A source module that names the original it continues.",
      "take-provenance: the selected source module names no original to branch",
      "Select the branch source module, or save this one as an original.",
    );
  if (props.create?.mode === "save" && recipe.branch !== undefined)
    warnings.push(
      motionTakeConstraint(
        "$input.create.mode",
        props.create.mode,
        "The mode branch for a source module that names its original.",
        "take-provenance: the source module names an original, so the take is a branch at the anchor of that original",
        "Create it with the mode branch, or select the original source module.",
      ),
    );

  let parent: IAutoMovieHostMotionTakeSource | undefined;
  let parentCut: IResolvedMotionTakeCut | undefined;
  let originalRequest: IAutoMovieCompilerFilm.ITake | undefined;
  let previous: AutoMovieCompiler | undefined;
  // Whether a warning already tells what makes the take another one than the saved.
  let isExplained: boolean = changes.length !== 0;
  if (recipe.branch) {
    previous = compiler.open(recipe.branch.source);
    const original: IMotionTakeArtifact =
      await readMotionTakeArtifact(root, recipe.branch.artifact, previous.film);
    const originalInputs: IMotionTakeSourceRecord = await readMotionTakeSource(
      root,
      recipe.branch.source,
      original.take,
    );
    isExplained ||= originalInputs.changes.length !== 0;
    warnings.push(
      ...originalInputs.changes.map(
        (change: IAutoMovieConstraintError): IAutoMovieConstraintError => ({
          ...change,
          path: change.path.replace("$artifact", "$parent"),
        }),
      ),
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
        warnings: [...warnings, ...(originalCut.warnings ?? [])],
      };
    warnings.push(...(originalCut.warnings ?? []));
    parentCut = originalCut.value;
    originalRequest = {
      production: parentCut.production,
      productionId: parent.production,
      take: parent.take,
      source: originalInputs.source,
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
  let resolved: IAutoMovieResult<
    IResolvedMotionTakeCut,
    IAutoMovieCompilerFinding,
    AutoMovieHostMotionTake.ICutTimeline | null
  > = resolveMotionTakeCut(current, recipe, selection);
  if (!resolved.success && resolved.value !== null && artifact !== undefined) {
    // The edit no longer has the saved occurrence. What it shows then is opened.
    const { duration }: AutoMovieHostMotionTake.ICutTimeline["production"] =
      resolved.value.production;
    const isInside: boolean = selection.outputSeconds < duration;
    warnings.push(...resolved.errors);
    isExplained = true;
    resolved = resolveMotionTakeCut(current, recipe, {
      outputSeconds: isInside ? selection.outputSeconds : duration,
      side: isInside ? "after" : "before",
    });
  }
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
    source,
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
  if (!admitted.success) {
    if (artifact === undefined)
      return { ...admitted, value: { cut }, warnings };
    if (!isExplained) warnings.push(...admitted.errors);
  }
  let continuation: IAutoMovieCompilerMotion.IBranch | undefined;
  if (recipe.branch?.edit && parentCut && previous) {
    const performed = parentCut.production.performance(
      parentCut.occurrence.entryId,
    );
    warnings.push(...(performed.warnings ?? []));
    // Without a continuation the take still plays. Only its editable copy is missing.
    if (!performed.success) warnings.push(...performed.errors);
    else {
      const joined = previous.motion.author.branch(performed.value, {
        ...recipe.branch.edit,
        savedSecond: parentCut.occurrence.filmSecond,
      });
      warnings.push(...(joined.warnings ?? []));
      if (joined.success) continuation = joined.value;
      else warnings.push(...joined.errors);
    }
  }
  const restaged: ReturnType<typeof continueStagedTake> | undefined =
    recipe.branch?.staging !== undefined && parentCut !== undefined
      ? continueStagedTake(current, recipe.branch.staging, parentCut)
      : undefined;
  warnings.push(...(restaged?.findings ?? []));
  const take: IAutoMovieMotionTake = admitted.success
    ? admitted.value
    : artifact!.take;
  return {
    success: true,
    value: {
      root,
      take,
      recipe,
      cut,
      ...(continuation ? { continuation } : {}),
      ...(restaged?.value ? { restaged: restaged.value } : {}),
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
