import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { ILieOnSurfaceSeatKey } from "./ILieOnSurfaceSeatKey";
import { LIE_DOWN_POSES } from "./LIE_DOWN_POSES";

/**
 * The seated key on the edge: upright, the thighs level along the seat and
 * each shank leaning forward from upright by as much as brings its ankle to
 * its height over the floor, `acos((hip - ankle) / shank)`, so the soles rest
 * on the floor; a seat higher than the shank and the ankle leaves the shanks
 * upright and the feet hanging.
 * Parameter body: The body.
 * Returns: The reader of the key and whether its soles reach the floor, at the
 * seated hips' height and the floor's, world metres.
 */
export function prepareLieOnSurfaceSeatKey(
  body: IAutoMovieMotionHumanBody,
): (hip: number, floor: number) => ILieOnSurfaceSeatKey {
  const { ankleHeight, shank }: IAutoMovieMotionHumanBody["measure"] =
    body.measure;
  return (hip: number, floor: number): ILieOnSurfaceSeatKey => {
    const reach: number = (hip - floor - ankleHeight) / shank;
    const lean: number =
      reach >= 1 ? 0 : (Math.acos(Math.max(-1, reach)) * 180) / Math.PI;
    const knee: number = 90 - lean;
    return {
      pose: {
        pitch: 0,
        roll: 0,
        joints: {
          ...LIE_DOWN_POSES.sit.joints,
          leftUpperLeg: [90, 5, 0],
          rightUpperLeg: [90, 5, 0],
          leftLowerLeg: [knee, 0, 0],
          rightLowerLeg: [knee, 0, 0],
          // The shank's foot end ahead of its knee plantarflexes the ankle by the lean, the sole level.
          leftFoot: [-lean, 0, 0],
          rightFoot: [-lean, 0, 0],
          leftUpperArm: [10, 10, 0],
          rightUpperArm: [10, 10, 0],
        },
      },
      planted: reach <= 1,
    };
  };
}
