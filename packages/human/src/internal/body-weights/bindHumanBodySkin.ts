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
 * Both follow from the person's own surface, joints and ranges (`weighSkinRows`,
 * `deriveSkinFolds`). The answer follows from the input alone, so a preparation may keep
 * it (`IHumanStageKeeper`). The observer sees the work and decides nothing.
 */
export function bindHumanBodySkin(
  input: IHumanBodySkinInput,
  { lap, onSubStage }: IHumanSkinStageObserver,
): IHumanBodySkin {
  const { coincident, palette, restBones, bones, given } = input;
  const start: number = onSubStage === undefined ? 0 : performance.now();
  const rows: IHumanBodyWeightDenseRows = weighSkinRows({
    ...input,
    rest: restBones,
    parents: new Map(
      bones.map(({ bone, parent }): [string, string | null] => [bone, parent]),
    ),
  });
  const { boneIndices, weights } = packHumanBodySkinWeights({
    positions: input.positions,
    coincident,
    palette,
    rows,
    slots: 8,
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
