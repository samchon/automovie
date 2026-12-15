import type { IMotionTakeSelection } from "./IMotionTakeSelection";
import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";
import type { IMotionTakeSourceRecord } from "./IMotionTakeSourceRecord";
import { AutoMovieCoreMotionTake } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieConstraintError,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieResult,
} from "@automovie/interface";
import { realpath } from "node:fs/promises";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import type { IPreparedMotionTake } from "./IPreparedMotionTake";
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
    IAutoMovieConstraintError | IAutoMovieMotionError,
    AutoMovieHostMotionTake.IOpenFallback | null
  >
> {
  const root: string = await realpath(props.root);
  const saved: IAutoMovieMotionTake | undefined =
    props.create === undefined
      ? (await readMotionTakeArtifact(root, props.artifact)).take
      : undefined;
  const { recipe, provenance }: IMotionTakeSourceRecord =
    await readMotionTakeSource(root, props.source, saved);
  const warnings: IAutoMovieConstraintError[] = [];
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
  let lineage: IAutoMovieMotionTake["parent"];
  if (recipe.branch) {
    const original: { take: IAutoMovieMotionTake; sha256: string } =
      await readMotionTakeArtifact(root, recipe.branch.artifact);
    if (original.take.parent !== undefined)
      return refuse(
        "$input.source.branch.artifact",
        { artifact: recipe.branch.artifact, parent: original.take.parent },
        "A saved original take with no parent.",
        "take-provenance: branch the saved original take",
        "Select the original saved artifact as the branch parent.",
      );
    lineage = { path: recipe.branch.artifact, sha256: original.sha256 };
    if (
      saved &&
      (saved.parent?.path !== lineage.path ||
        saved.parent.sha256 !== lineage.sha256)
    )
      throw new Error(
        "take-provenance: saved branch parent differs from the original artifact",
      );
    const originalInputs: IMotionTakeSourceRecord = await readMotionTakeSource(
      root,
      recipe.branch.source,
      original.take,
    );
    parent = originalInputs.recipe;
    if (
      parent.branch ||
      parent.production !== recipe.production ||
      parent.take === recipe.take
    )
      return refuse(
        "$input.source.take",
        {
          original: {
            production: parent.production,
            take: parent.take,
            branch: parent.branch !== undefined,
          },
          requested: { production: recipe.production, take: recipe.take },
        },
        "A different take name in the same production, using the original source.",
        "take-provenance: branch requires a distinct take in the original production",
        "Give the branch its own name and load the original source from the same production.",
      );
    const originalCut: IAutoMovieResult<
      IResolvedMotionTakeCut,
      IAutoMovieConstraintError,
      AutoMovieHostMotionTake.ICutTimeline | null
    > = resolveMotionTakeCut(parent, original.take.anchor);
    if (!originalCut.success)
      return {
        ...originalCut,
        value: originalCut.value === null ? null : { cut: originalCut.value },
      };
    warnings.push(...(originalCut.warnings ?? []));
    parentCut = originalCut.value;
    AutoMovieCoreMotionTake.verifyMotionTake(original.take, {
      production: parent.production,
      take: parent.take,
      anchor: parentCut.anchor,
      source: {
        module: recipe.branch.source,
        export: "createMotionTakeSource",
      },
      provenance: originalInputs.provenance,
    });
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
    IAutoMovieConstraintError,
    AutoMovieHostMotionTake.ICutTimeline | null
  > = resolveMotionTakeCut(recipe, selection);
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
  const { anchor }: IResolvedMotionTakeCut = cut;
  if (
    parentAnchor &&
    (anchor.sequence !== parentAnchor.sequence ||
      anchor.shot !== parentAnchor.shot ||
      anchor.sourceSeconds !== parentAnchor.sourceSeconds)
  )
    return {
      success: false,
      value: { cut },
      errors: [
        motionTakeConstraint(
          "$input.branch.anchor",
          { original: parentAnchor, branch: anchor },
          "The original saved sequence, shot and source second.",
          "take-anchor: branch changes the original saved placement",
          "Keep the original anchor while changing only the eligible continuation.",
        ),
      ],
      ...(warnings.length !== 0 ? { warnings } : {}),
    };
  const take: IAutoMovieMotionTake = AutoMovieCoreMotionTake.admitMotionTake({
    version: 1,
    production: recipe.production,
    take: recipe.take,
    source: { module: props.source, export: "createMotionTakeSource" },
    replay: "authored",
    anchor,
    provenance,
    ...(lineage === undefined ? {} : { parent: lineage }),
  });
  if (saved) AutoMovieCoreMotionTake.verifyMotionTake(saved, take);
  return {
    success: true,
    value: {
      root,
      take,
      recipe,
      cut,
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
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
    return {
      success: false,
      value: null,
      errors: [motionTakeConstraint(path, value, expected, reason, fix)],
      ...(warnings.length !== 0 ? { warnings } : {}),
    };
  }
}
