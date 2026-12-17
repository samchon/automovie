import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanFootHeadingPitch } from "../foot-support/humanFootHeadingPitch";
import { humanFootRoll } from "../foot-support/humanFootRoll";

/**
 * A foot rotation's heading, pitch and roll, degrees.
 */
export function footAttitude(
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanFoot.IAttitude {
  const angles: { heading: number; pitch: number } =
    humanFootHeadingPitch(rotation);
  return {
    heading: angles.heading,
    pitch: angles.pitch,
    roll: humanFootRoll(rotation),
  };
}
