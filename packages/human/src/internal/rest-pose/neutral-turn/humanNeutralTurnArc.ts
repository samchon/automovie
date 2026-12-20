import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";

/**
 * The shortest turn from one direction to another.
 *
 * @param from The first direction.
 * @param to The second direction.
 * @returns The unit quaternion that carries `from` onto `to`.
 */
export function humanNeutralTurnArc(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  const a: AutoMovieVector3Tuple = humanSegmentFrameUnit(from);
  const b: AutoMovieVector3Tuple = humanSegmentFrameUnit(to);
  const c: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(a, b);
  const q: AutoMovieQuaternionTuple = [
    c[0],
    c[1],
    c[2],
    1 + AutoMovieGeometrySolidVector.dot(a, b),
  ];
  const n: number = Math.hypot(...q);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}
