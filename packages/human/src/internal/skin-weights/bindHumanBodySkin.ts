import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { deriveSkinFolds } from "../body-correctives/deriveSkinFolds";
import type { IHumanSkinStageObserver } from "../skin-rig/IHumanSkinStageObserver";
import type { IHumanBodySkin } from "./IHumanBodySkin";
import type { IHumanBodySkinInput } from "./IHumanBodySkinInput";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { packHumanBodySkinWeights } from "./packHumanBodySkinWeights";
import { weighSkinRows } from "./weighSkinRows";

/**
 * Bind the skin of the body: its weights and the folds of its poses.
 *
 * A bone that moves several joints together is weighed joint by joint, each as a bone that
 * rides what carries it, and the shares are then drawn by the bone. The toes of a foot and
 * the tines of a fork are weighed by the law of every other bone.
 *
 * Both follow from the person's own surface, joints and ranges (`weighSkinRows`,
 * `deriveSkinFolds`). The answer follows from the input alone, so a preparation may keep
 * it (`IHumanStageKeeper`). The observer sees the work and decides nothing.
 */
export function bindHumanBodySkin(
  input: IHumanBodySkinInput,
  { lap, onSubStage }: IHumanSkinStageObserver,
): IHumanBodySkin {
  const { coincident, palette, restBones, bones, given, ends, pivots } = input;
  const start: number = onSubStage === undefined ? 0 : performance.now();
  const joints: readonly string[] = [...palette, ...pivots.map(({ bone }) => bone)];
  const rows: IHumanBodyWeightDenseRows = weighSkinRows({
    ...input,
    palette: joints,
    rest: [
      ...restBones,
      ...pivots.map(({ bone, carrier, parent, path }): IAutoMovieResolvedBone => ({
        ...restBones.find((one) => one.bone === carrier)!,
        bone,
        parent,
        worldPosition: path[0]!,
      })),
    ],
    parents: new Map(
      [...bones, ...pivots].map(({ bone, parent }): [string, string | null] => [bone, parent]),
    ),
    // What else the carrier would warm goes to the first of its pivots.
    given: new Map([
      ...given,
      ...pivots.map(({ bone, carrier }): [string, string] => [carrier, bone]).reverse(),
    ]),
    ends: new Map([
      ...ends,
      ...pivots.map(({ bone, path }): [string, readonly IAutoMovieVector3[]] => [bone, path.slice(1)]),
    ]),
  });
  const { boneIndices, weights } = packHumanBodySkinWeights({
    coincident,
    palette: joints,
    rows,
    slots: 8,
  });
  const followed: Int16Array = new Int16Array(boneIndices.length).fill(-1);
  const carriers: readonly number[] = pivots.map(({ carrier }) => palette.indexOf(carrier));
  boneIndices.forEach((slot, k): void => {
    const pivot: number = slot - palette.length;
    if (pivot < 0) return;
    followed[k] = pivot;
    boneIndices[k] = carriers[pivot]!;
  });
  onSubStage?.({
    stage: "bodyWeights",
    subStage: "heat",
    milliseconds: performance.now() - start,
    counts: { vertices: coincident.length, paletteJoints: palette.length },
  });
  lap("bodyWeights");
  return {
    boneIndices,
    weights,
    pivots: followed,
    borrowed: rows.borrowed,
    correctives: deriveSkinFolds(
      input,
      restBones,
      bones,
      { axes: input.jointAxes, rests: input.restFrames },
      given,
    ),
  };
}
