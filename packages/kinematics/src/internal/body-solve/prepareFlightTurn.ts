import { AutoMovieGeometryBodySolveOperations as Solve, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { prepareBody } from "./prepareBody";

const AXES: readonly Vector[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];

/**
 * Prepare the reading of how far a change of pose has turned a body in the air.
 *
 * Nothing outside turns a body in flight, so a change of its pose may add no
 * angular momentum. For masses `m` at the arms `a` from their centre that holds
 * to first order while `sum m a x (r - r0)` is zero: the condition of Eckart,
 * Some studies concerning rotating axes and polyatomic molecules, Physical Review
 * 47 (1935). The sum of `m a` is zero, so where the centre and `r0` lie does not
 * count. Over `sum m |a|^2` it is an angle.
 *
 * @param pose Shows the pose that the change starts from.
 */
export function prepareFlightTurn({ masses }: Pick<ReturnType<typeof prepareBody>, "masses">, pose: Solve.IArticulatedPose) {
  const centre: Vector = pose.centre();
  const arms: readonly Vector[] = masses.map((item) => V.subtract(pose.point(item.bone, item.centre), centre));
  const inertia: number = masses.reduce((sum, { mass }, i) => sum + mass * V.dot(arms[i]!, arms[i]!), 0);
  /** For each axis the direction in which each mass turns the body. */
  const along: readonly (readonly Vector[])[] = AXES.map((axis) =>
    masses.map(({ mass }, i) => V.scale(V.cross(axis, arms[i]!), mass / inertia)));
  return {
    /** Write the turn about each world axis, `scale` a radian. */
    read(scale: number, values: Float64Array, at: number): void {
      const points: readonly Vector[] = masses.map((item) => pose.point(item.bone, item.centre));
      for (const [k, list] of along.entries())
        values[at + k] = scale * list.reduce((sum, way, i) => sum + V.dot(way, V.subtract(points[i]!, centre)), 0);
    },
    /** Add its slopes, one row of `stride` after another. */
    slope(scale: number, rows: Float64Array, at: number, stride: number): void {
      for (const [i, item] of masses.entries()) {
        const point: Vector = pose.point(item.bone, item.centre);
        for (const [k, list] of along.entries()) pose.pointSlope(item.bone, point, list[i]!, scale, rows, at + k * stride);
      }
    },
  };
}
