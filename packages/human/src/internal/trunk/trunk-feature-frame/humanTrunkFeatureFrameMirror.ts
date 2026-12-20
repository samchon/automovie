import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";

/**
 * A left frame reflected onto the right side (rule J6): z negated, and the
 * lateral axis negated so the frame stays right-handed.
 *
 * @param frame The left frame.
 * @returns The right frame.
 */
export function humanTrunkFeatureFrameMirror(
  frame: IAutoMovieHumanTrunkFeatureFrame.IFrame,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  function flip(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [v[0], v[1], -v[2]];
  }

  return {
    origin: flip(frame.origin),
    axis: flip(frame.axis),
    up: flip(frame.up),
    lateral: AutoMovieGeometrySolidVector.cross(flip(frame.axis), flip(frame.up)),
  };
}
