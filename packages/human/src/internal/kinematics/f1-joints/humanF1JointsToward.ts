import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1Joints,
} from "@automovie/interface";

import { advanceHumanBoneFan } from "../bone-axis/advanceHumanBoneFan";

/** The point `length` millimetres past `from` along the mean of the unit directions of `segments`: where a limb's path runs on past its knuckles toward its digits. */
export function humanF1JointsToward(
  from: AutoMovieVector3Tuple,
  segments: IAutoMovieHumanF1Joints.TowardSegments,
  length: number,
): AutoMovieVector3Tuple {
  return advanceHumanBoneFan(from, segments, length);
}
