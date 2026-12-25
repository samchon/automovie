import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import type { IAutoMovieConicHermiteField } from "../../../geometry/curve/IAutoMovieConicHermiteField";
import { norm } from "../engineConicArcField/norm";
import { logSum } from "./logSum";
import { logBinary64 } from "../../binary64/binary64Operations";

/** Unit tangent from positive projective pair sums. */
export function direction<T>(
  ops: IAutoMovieAlgebra<T>,
  patch: IAutoMovieConicHermite.IPatch<T>,
  reading: IAutoMovieConicHermiteField.IProjective<T>,
  position: "first" | "interior" | "last",
): IAutoMovieConicHermiteField.IDirection<T> {
  if (position !== "interior") {
    const first: readonly [T, T] =
      position === "first" ? patch.points[0]! : patch.points[2]!;
    const last: readonly [T, T] =
      position === "first" ? patch.points[1]! : patch.points[3]!;
    const x: T = ops.multiply(patch.deficit, ops.subtract(last[0], first[0]));
    const y: T = ops.multiply(patch.height, ops.subtract(last[1], first[1]));
    const edge: T = norm(ops, x, y);
    return {
      tangent:
        position === "first"
          ? [ops.constant(0), ops.constant(1)]
          : [
              ops.divide(ops.subtract(ops.constant(0), x), edge),
              ops.divide(y, edge),
            ],
      logSpeed: ops.log(edge),
    };
  }
  const xs: T[] = [];
  const ys: T[] = [];
  for (let i: number = 0; i < 4; i++)
    for (let j: number = i + 1; j < 4; j++) {
      const coefficient: T = ops.add(
        ops.add(reading.logs[i]!, reading.logs[j]!),
        ops.constant(logBinary64(j - i)),
      );
      const dx: T = ops.subtract(patch.points[j]![0], patch.points[i]![0]);
      const dy: T = ops.subtract(patch.points[j]![1], patch.points[i]![1]);
      if (ops.value(dx) > 0) xs.push(ops.add(coefficient, ops.log(dx)));
      if (ops.value(dy) > 0) ys.push(ops.add(coefficient, ops.log(dy)));
    }
  const lx: T = ops.add(ops.log(patch.deficit), logSum(ops, xs));
  const ly: T = ops.add(ops.log(patch.height), logSum(ops, ys));
  const gauge: T = ops.constant(Math.max(ops.value(lx), ops.value(ly)));
  const x: T = ops.exp(ops.subtract(lx, gauge));
  const y: T = ops.exp(ops.subtract(ly, gauge));
  const speed: T = norm(ops, x, y);
  return {
    tangent: [
      ops.divide(ops.subtract(ops.constant(0), x), speed),
      ops.divide(y, speed),
    ],
    logSpeed: ops.add(gauge, ops.log(speed)),
  };
}
