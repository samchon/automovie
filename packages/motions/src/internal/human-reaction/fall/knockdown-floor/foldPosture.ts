import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IKnockdownFloorFold } from "./IKnockdownFloorFold";

/**
 * The folded clinical request, with its root at zero facing +Z.
 */
export function foldPosture(folded: IKnockdownFloorFold): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: folded.pitch,
    roll: 0,
    joints: folded.joints,
    limbs: {},
  };
}
