import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";
import { humanSkeletonMathUnit } from "../../kinematics/skeleton-math/humanSkeletonMathUnit";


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
  const a: AutoMovieVector3Tuple = humanSkeletonMathUnit(from);
  const b: AutoMovieVector3Tuple = humanSkeletonMathUnit(to);
  const c: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(a, b);
  const q: AutoMovieQuaternionTuple = [c[0], c[1], c[2], 1 + AutoMovieEngineSolidVector.dot(a, b)];
  const n: number = Math.hypot(...q);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}
