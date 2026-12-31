import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import {
  addMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";
import { linearCentre } from "./linearCentre";
import { rotateFractions } from "./rotateFractions";

/** Apply the sampled orientation before rounding the translated centre. */
export function placedCentre(
  traveller: ITraveller,
  rotation: IAutoMovieQuaternion,
  offset: IAutoMovieVector3,
  time: number,
): readonly IMotionKeyFraction[] {
  const origin: readonly IMotionKeyFraction[] =
    linearCentre(traveller, { x: 0, y: 0, z: 0 }, time, time)![0];
  if (offset.x === 0 && offset.y === 0 && offset.z === 0) return origin;
  return rotateFractions(rotation, [offset.x, offset.y, offset.z].map(toMotionKeyFraction), false)
    .map((value, i) => addMotionKeyFractions(origin[i]!, value));
}
