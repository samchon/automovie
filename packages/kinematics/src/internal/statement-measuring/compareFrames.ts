import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";

import type { IAskedRange } from "./IAskedRange";
import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import { chooseTurn } from "./chooseTurn";

const DEGREE: number = 180 / Math.PI;

/**
 * See the frame `b` from the frame `a`: its place in metres, then its turn as one rotation
 * vector in degrees, both in the axes of `a`.
 *
 * With places `p`, attitudes `R` and the columns `v` and `w` of both, the place is
 * `Ra^T (pb - pa)` and changes by `Ra^T (vb - va - wa x (pb - pa))`. The turn is the
 * rotation vector `r` of `Ra^T Rb` and changes by `J^-1(r) Ra^T (wb - wa)`.
 *
 * @reference mink b47eee4e5b30c3d0c692553b99bc1b2b8417f3ed (Apache-2.0),
 * `src/mink/tasks/relative_frame_task.py`: the method, two frames as six rows with the
 * inverse left Jacobian of the turn between them.
 *
 * @param asked What is asked of the three components of the turn, degrees, or `null`.
 */
export function compareFrames(
  a: IMovedFrame,
  b: IMovedFrame,
  asked: readonly (IAskedRange | null)[] | null,
): IComparison {
  const { turnVector, multiplyTurns, inverseLeftJacobian } = AutoMovieGeometryRotationVectorOperations;
  const count: number = a.columns.length / 6;
  const { x, y, z, w } = a.at.rotation;
  const back: Float64Array = Float64Array.of(-x, -y, -z, w);
  const [px, py, pz] = [
    b.at.position.x - a.at.position.x,
    b.at.position.y - a.at.position.y,
    b.at.position.z - a.at.position.z,
  ];
  const value: Float64Array = new Float64Array(6);
  turnVector(back, 0, px, py, pz, value, 0);

  const other = b.at.rotation;
  const turn: Float64Array = new Float64Array(4);
  multiplyTurns(back, 0, [other.x, other.y, other.z, other.w], 0, turn, 0);
  const vector: Float64Array = chooseTurn(turn, asked);
  vector.forEach((one: number, axis: number): void => {
    value[3 + axis] = one * DEGREE;
  });
  const rate: Float64Array = new Float64Array(9);
  inverseLeftJacobian(vector[0]!, vector[1]!, vector[2]!, rate, 0);

  const change: readonly Float64Array[] = Array.from(
    { length: 6 },
    (): Float64Array => new Float64Array(count),
  );
  const seen: Float64Array = new Float64Array(3);
  for (let column: number = 0; column < count; ++column) {
    const of = ({ columns }: IMovedFrame, row: number): number => columns[count * row +
      column]!;
    const [wx, wy, wz] = [of(a, 3), of(a, 4), of(a, 5)];
    turnVector(
      back,
      0,
      of(b, 0) - of(a, 0) - (wy * pz - wz * py),
      of(b, 1) - of(a, 1) - (wz * px - wx * pz),
      of(b, 2) - of(a, 2) - (wx * py - wy * px),
      seen,
      0,
    );
    for (let axis: number = 0; axis < 3; ++axis)
      change[axis]![column] = seen[axis]!;
    turnVector(back, 0, of(b, 3) - wx, of(b, 4) - wy, of(b, 5) - wz, seen, 0);
    for (let axis: number = 0; axis < 3; ++axis)
      change[3 +
        axis]![column] =
        DEGREE * (rate[3 *
        axis]! * seen[0]! +
        rate[3 * axis +
        1]! * seen[1]! +
        rate[3 * axis +
        2]! * seen[2]!);
  }
  return { value, change, drifts: a.drifts && b.drifts };
}
