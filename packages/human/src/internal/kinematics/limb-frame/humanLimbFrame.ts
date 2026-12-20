import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanLimbFrameOrthogonal } from "./humanLimbFrameOrthogonal";
import { humanLimbFrameUnit } from "./humanLimbFrameUnit";

/**
 * A frame from an origin, a normal toward increasing station and an
 * in-plane axis, completed so that the normal is `v x u`.
 */
export function humanLimbFrame(
  origin: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
): IAutoMovieLoftSectionFrame {
  const n: AutoMovieVector3Tuple = humanLimbFrameUnit(normal);
  const a: AutoMovieVector3Tuple = humanLimbFrameOrthogonal(u, n);
  return { origin, u: a, v: AutoMovieGeometrySolidVector.cross(a, n) };
}
