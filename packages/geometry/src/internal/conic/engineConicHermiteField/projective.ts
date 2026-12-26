import type { IAutoMovieAlgebra } from "../../../geometry/construction/IAutoMovieAlgebra";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import type { IAutoMovieConicHermiteField } from "../../../geometry/curve/IAutoMovieConicHermiteField";
import { sumAtMaximum } from "./sumAtMaximum";
import { logBinary64 } from "../../binary64/binary64Operations";

/**
 * Read the rational cubic point at a log-odds clock or an endpoint.
 *
 * Throws for an interior reading without its clock.
 */
export function projective<T>(
  ops: IAutoMovieAlgebra<T>,
  patch: IAutoMovieConicHermite.IPatch<T>,
  weights: readonly T[],
  clock: number | null,
  position: "first" | "interior" | "last" = "interior",
): IAutoMovieConicHermiteField.IProjective<T> {
  if (position === "first")
    return { point: [patch.extent, ops.constant(0)], logs: [] };
  if (position === "last")
    return {
      point: [ops.subtract(patch.extent, patch.deficit), patch.height],
      logs: [],
    };
  if (clock === null)
    throw new Error(
      "An interior G2 projective reading requires its log-odds clock",
    );
  const raw: T[] = weights.map((weight: T, i: number): T =>
    ops.add(
      weight,
      ops.constant((i === 1 || i === 2 ? logBinary64(3) : 0) + i * clock),
    ),
  );
  const primals: number[] = raw.map((value: T): number => ops.value(value));
  const maximum: number = Math.max(...primals);
  const pivot: number = primals.indexOf(maximum);
  const normalizer: T = sumAtMaximum(ops, raw, maximum);
  const logs: T[] = raw.map((value: T): T => ops.subtract(value, normalizer));
  const base: readonly [T, T] = patch.points[pivot]!;
  let x: T = base[0];
  let y: T = base[1];
  for (let i: number = 0; i < 4; i++) {
    const probability: T = ops.exp(logs[i]!);
    x = ops.add(
      x,
      ops.multiply(probability, ops.subtract(patch.points[i]![0], base[0])),
    );
    y = ops.add(
      y,
      ops.multiply(probability, ops.subtract(patch.points[i]![1], base[1])),
    );
  }
  return {
    point: [
      ops.subtract(patch.extent, ops.multiply(patch.deficit, x)),
      ops.multiply(patch.height, y),
    ],
    logs,
  };
}
