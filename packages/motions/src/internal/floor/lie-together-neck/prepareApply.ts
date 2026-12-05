import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanJoints } from "@automovie/interface";
import { prepareHumanHeadShare } from "../../partner-contact/prepareHumanHeadShare";

import type { INeck as ILieTogetherNeckNeck } from "./INeck";
import type { NeckBone } from "./NeckBone";

/**
 * Prepare the neck's side bend and flexion at a ratio, added over a
 * posture's own.
 * Parameter n: The lift.
 * Returns: A reader of the posture with the lift added, from the posture and
 * the ratio.
 */
export function prepareApply(
  n: ILieTogetherNeckNeck,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  const flex = prepareHumanHeadShare(0);
  const tilt = prepareHumanHeadShare(1);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const flexion: IAutoMovieMotionHumanJoints.Angles = flex(
      n.flexion * ratio,
    );
    const bend: IAutoMovieMotionHumanJoints.Angles = tilt(n.tilt * ratio);
    function added(bone: NeckBone): readonly [number, number, number] {
      const held: readonly [number, number, number] = posture.joints[
        bone
      ] ?? [0, 0, 0];
      return [held[0] + flexion[bone]![0], held[1] + bend[bone]![1], held[2]];
    }
    return {
      ...posture,
      joints: { ...posture.joints, neck: added("neck"), head: added("head") },
    };
  };
}
