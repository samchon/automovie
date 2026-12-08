import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { createHumanPostureRotation } from "../body-kinematics/createHumanPostureRotation";
import type { IJumpAirborneTouchdown } from "./IJumpAirborneTouchdown";

/**
 * A landing posture's reader carrying the touchdown attitude away between
 * touchdown and settled.
 */
export function prepareJumpAirborneLanded(
  touch: IJumpAirborneTouchdown,
  start: number,
  end: number,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const decay: (t: number) => { value: number } =
    AutoMovieEngineMotionSampling.prepareInertializeOffset(
      touch.angle,
      0,
      end - start,
    );
  const rotate: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(touch.axis);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    if (t < start || t >= end) return posture;
    const decayed: number = decay(t - start).value;
    return decayed === 0
      ? posture
      : {
          ...posture,
          rotation: {
            ...createHumanPostureRotation(
              touch.about,
              rotate(decayed),
            ),
            planted: true,
          },
        };
  };
}
