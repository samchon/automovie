import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import type { IHumanTrackKeys } from "./IHumanTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/*
 * A joint's clinical angles as a joint track, from their keys: `x` flexion,
 * `y` abduction, `z` twist, degrees.
 */
export function prepareHumanJointTrack(
  keys: prepareHumanJointTrack.IKeys,
): IAutoMovieMotionHumanPreparedJoint {
  return {
    type: "joint",
    ...prepareHumanTrackBase(keys),
    bone: keys.bone,
    angles: prepareHumanCurve({ type: "vector", keys: keys.angles }),
    blend: keys.blend,
  };
}
export namespace prepareHumanJointTrack {
  /* The joint's keys. */
  export interface IKeys extends IHumanTrackKeys {
    /* The joint. */
    bone: AutoMovieHumanoidBone;

    /* Flexion, abduction and twist keys, degrees, as `x`, `y` and `z`. */
    angles: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[];

    /* Whether they replace the angles beneath or add to them. */
    blend: "replace" | "add";
  }
}
