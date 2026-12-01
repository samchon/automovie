import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrackKeys } from "./IHumanTrackKeys";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/*
 * A chain turned toward a live input as an aim track. The weights must
 * number the bones, each in [0, 1] and the last 1, so the aimed bone meets
 * its target; any other share leaves it short and throws.
 */
export function prepareHumanAimTrack(
  keys: prepareHumanAimTrack.IKeys,
): IAutoMovieMotionHumanPreparedAim {
  if (
    keys.weights.length !== keys.bones.length ||
    keys.weights.at(-1) !== 1 ||
    keys.weights.some((w: number): boolean => !(w >= 0 && w <= 1))
  )
    throw new Error(
      `an aim's weights must number its ${keys.bones.length} bones, each in [0, 1] and the last 1; fix: give the aimed bone 1`,
    );
  return {
    type: "aim",
    ...prepareHumanTrackBase(keys),
    input: keys.input,
    bones: keys.bones,
    weights: keys.weights,
    axis: keys.axis,
    ...(keys.point === undefined ? {} : { point: keys.point }),
  };
}
export namespace prepareHumanAimTrack {
  /* The aim's chain and target. */
  export interface IKeys extends IHumanTrackKeys {
    /* The live input aimed at. */
    input: string;

    /* The chain from its root to the bone aimed. */
    bones: readonly AutoMovieHumanoidBone[];

    /* Each bone's share of the turn. */
    weights: readonly number[];

    /* The aimed axis in the last bone's own frame, unit length. */
    axis: IAutoMovieVector3;

    /* The point the axis leaves from, in that frame; the origin when absent. */
    point?: IAutoMovieVector3;
  }
}
