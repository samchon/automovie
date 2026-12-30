import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { deriveSkinFolds } from "../body-correctives/deriveSkinFolds";
import type { IHumanSkinStageObserver } from "../skin-rig/IHumanSkinStageObserver";
import type { IHumanBodySkin } from "./IHumanBodySkin";
import type { IHumanBodySkinInput } from "./IHumanBodySkinInput";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { canWeighAuthoredOwners } from "./canWeighAuthoredOwners";
import { derivePelvisBranches } from "./derivePelvisBranches";
import { packHumanBodySkinWeights } from "./packHumanBodySkinWeights";
import { bindAuthoredSkinWeights } from "./weighAuthoredSkinRows";
import { weighSkinRows } from "./weighSkinRows";

/**
 * Bind the skin of the body: its weights and the folds of its poses.
 *
 * A bone that moves several joints together is weighed joint by joint, each as a bone that
 * rides what carries it, and the shares are then drawn by the bone. The toes of a foot and
 * the tines of a fork are weighed by the law of every other bone.
 *
 * When authored anatomical-region correspondences (`owners`, `coordinates`) are supplied on
 * a human skeleton, weights follow directly from each vertex's anatomical region, rest
 * skeleton and seam-collar smoothing (`weighAuthoredSkinRows`), per `construction/rig.md`.
 * Otherwise (e.g. synthetic non-human fixtures) binding falls back to `weighSkinRows`.
 */
export function bindHumanBodySkin(
  input: IHumanBodySkinInput,
  { lap, onSubStage }: IHumanSkinStageObserver,
): IHumanBodySkin {
  const { palette, restBones, bones, given, ends, pivots, owners, coordinates, partners } = input;
  const start: number = onSubStage === undefined ? 0 : performance.now();
  const joints: readonly string[] = [
    ...palette,
    ...pivots.map(({ bone }) => bone),
  ];
  const rest: readonly IAutoMovieResolvedBone[] = [
    ...restBones,
    ...pivots.map(({ bone, carrier, parent, path }): IAutoMovieResolvedBone => ({
      ...restBones.find((one) => one.bone === carrier)!,
      bone,
      parent,
      worldPosition: path[0]!,
    })),
  ];
  const parents: ReadonlyMap<string, string | null> = new Map(
    [...bones, ...pivots].map(({ bone, parent }): [string, string | null] => [bone, parent]),
  );
  // What else the carrier would warm goes to the first of its pivots.
  const mergedGiven: ReadonlyMap<string, string> = new Map([
    ...given,
    ...pivots.map(({ bone, carrier }): [string, string] => [carrier, bone]).reverse(),
  ]);
  const mergedEnds: ReadonlyMap<string, readonly IAutoMovieVector3[]> = new Map([
    ...ends,
    ...pivots.map(({ bone, path }): [string, readonly IAutoMovieVector3[]] => [bone, path.slice(1)]),
  ]);
  const useAuthored: boolean =
    owners !== undefined &&
    coordinates !== undefined &&
    canWeighAuthoredOwners(owners) &&
    coordinates.length === input.positions.length &&
    palette.includes("hips") &&
    palette.includes("chest");
  const carriers: readonly number[] = pivots.map(({ carrier }) =>
    palette.indexOf(carrier),
  );
  const paletteLen: number = palette.length;
  let boneIndices: number[];
  let weights: number[];
  let followed: Int16Array;
  let borrowed: readonly number[];
  if (useAuthored) {
    const direct = bindAuthoredSkinWeights({
      ...input,
      palette: joints,
      rest,
      parents,
      given: mergedGiven,
      ends: mergedEnds,
      owners: owners!,
      coordinates: coordinates!,
      partners,
      basePaletteCount: paletteLen,
      pivotCarriers: carriers,
    });
    boneIndices = direct.boneIndices;
    weights = direct.weights;
    followed = direct.pivots;
    borrowed = direct.borrowed;
  } else {
    const rows: IHumanBodyWeightDenseRows = weighSkinRows({
      ...input,
      palette: joints,
      rest,
      parents,
      given: mergedGiven,
      ends: mergedEnds,
      ...(input.branches?.has("hips")
        ? {}
        : {
            deriveBranches: (depth) => derivePelvisBranches(restBones, depth),
          }),
    });
    const packed = packHumanBodySkinWeights({
      palette: joints,
      rows,
      slots: 8,
    });
    boneIndices = packed.boneIndices;
    weights = packed.weights;
    borrowed = rows.borrowed;
    followed = new Int16Array(boneIndices.length).fill(-1);
    for (let k: number = 0; k < boneIndices.length; ++k) {
      const pivot: number = boneIndices[k]! - paletteLen;
      if (pivot < 0) continue;
      followed[k] = pivot;
      boneIndices[k] = carriers[pivot]!;
    }
  }
  onSubStage?.({
    stage: "bodyWeights",
    subStage: useAuthored ? "authored" : "heat",
    milliseconds: performance.now() - start,
    counts: { vertices: input.positions.length / 3, paletteJoints: palette.length },
  });
  lap("bodyWeights");
  return {
    boneIndices,
    weights,
    pivots: followed,
    borrowed,
    correctives: deriveSkinFolds(
      input,
      restBones,
      bones,
      { axes: input.jointAxes, rests: input.restFrames },
      given,
      partners,
    ),
  };
}
