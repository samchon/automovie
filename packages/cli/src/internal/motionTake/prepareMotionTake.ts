import { AutoMovieEngineMotionTake } from "@automovie/engine";
import type {
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
} from "@automovie/interface";
import { realpath } from "node:fs/promises";

import type { AutoMovieCliMotionTake } from "../../motionTake/AutoMovieCliMotionTake";
import type { IAutoMovieCliMotionTakeSource } from "../../motionTake/IAutoMovieCliMotionTakeSource";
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
  props: AutoMovieCliMotionTake.IOpenInput,
): Promise<{
  root: string;
  take: IAutoMovieMotionTake;
  recipe: IAutoMovieCliMotionTakeSource;
  cut: ReturnType<typeof resolveMotionTakeCut>;
  parent?: IAutoMovieCliMotionTakeSource;
  parentCut?: ReturnType<typeof resolveMotionTakeCut>;
}> {
  const root: string = await realpath(props.root);
  const saved: IAutoMovieMotionTake | undefined =
    props.create === undefined
      ? (await readMotionTakeArtifact(root, props.artifact)).take
      : undefined;
  const {
    recipe,
    provenance,
  }: Awaited<ReturnType<typeof readMotionTakeSource>> = await readMotionTakeSource(
    root,
    props.source,
    saved,
  );
  if (
    props.create &&
    (props.create.mode === "branch") !== (recipe.branch !== undefined)
  )
    throw new Error(
      "take-provenance: select the matching original or branch source module",
    );

  let parent: IAutoMovieCliMotionTakeSource | undefined;
  let parentCut: ReturnType<typeof resolveMotionTakeCut> | undefined;
  let lineage: IAutoMovieMotionTake["parent"];
  if (recipe.branch) {
    const original: Awaited<ReturnType<typeof readMotionTakeArtifact>> =
      await readMotionTakeArtifact(root, recipe.branch.artifact);
    if (original.take.parent !== undefined)
      throw new Error("take-provenance: branch the saved original take");
    lineage = { path: recipe.branch.artifact, sha256: original.sha256 };
    if (
      saved &&
      (saved.parent?.path !== lineage.path ||
        saved.parent.sha256 !== lineage.sha256)
    )
      throw new Error(
        "take-provenance: saved branch parent differs from the original artifact",
      );
    const originalInputs: Awaited<ReturnType<typeof readMotionTakeSource>> =
      await readMotionTakeSource(root, recipe.branch.source, original.take);
    parent = originalInputs.recipe;
    if (
      parent.branch ||
      parent.production !== recipe.production ||
      parent.take === recipe.take
    )
      throw new Error(
        "take-provenance: branch requires a distinct take in the original production",
      );
    parentCut = resolveMotionTakeCut(parent, original.take.anchor);
    AutoMovieEngineMotionTake.verifyMotionTake(original.take, {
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
  const selection:
    | Parameters<typeof AutoMovieEngineMotionTake.resolveMotionTakeAnchor>[2]
    | undefined =
    parentAnchor ??
    saved?.anchor ??
    (props.create?.mode === "save" ? props.create : undefined);
  if (selection === undefined)
    throw new Error("take-anchor: missing selected output time");
  const cut: ReturnType<typeof resolveMotionTakeCut> = resolveMotionTakeCut(
    recipe,
    selection,
  );
  const { anchor }: ReturnType<typeof resolveMotionTakeCut> = cut;
  if (
    parentAnchor &&
    (anchor.sequence !== parentAnchor.sequence ||
      anchor.shot !== parentAnchor.shot ||
      anchor.sourceSeconds !== parentAnchor.sourceSeconds)
  )
    throw new Error("take-anchor: branch changes the original saved placement");
  const take: IAutoMovieMotionTake = AutoMovieEngineMotionTake.admitMotionTake({
    version: 1,
    production: recipe.production,
    take: recipe.take,
    source: { module: props.source, export: "createMotionTakeSource" },
    replay: "authored",
    anchor,
    provenance,
    ...(lineage === undefined ? {} : { parent: lineage }),
  });
  if (saved) AutoMovieEngineMotionTake.verifyMotionTake(saved, take);
  return {
    root,
    take,
    recipe,
    cut,
    ...(parent === undefined ? {} : { parent }),
    ...(parentCut === undefined ? {} : { parentCut }),
  };
}
