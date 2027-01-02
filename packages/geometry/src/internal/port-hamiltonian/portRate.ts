import type { IAutoMovieGeometryError } from "@automovie/interface";

import type { AutoMovieGeometryPortHamiltonian } from "../../physics/dynamics/AutoMovieGeometryPortHamiltonian";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { rateOverflow } from "./rateOverflow";

/** Apply each row directly, keeping the supplied order of the state components. */
export function portRate(
  gradient: ArrayLike<number>,
  interconnection: ArrayLike<number>,
  dissipation: ArrayLike<number>,
  input: ArrayLike<number>,
): AutoMovieGeometryPortHamiltonian.IResult {
  const size: number = gradient.length;
  const errors: IAutoMovieGeometryError[] = [];
  function check(path: string, length: number, expected: number): void {
    if (length !== expected)
      errors.push({
        domain: "geometry",
        kind: "measurement",
        severity: "error",
        path,
        value: length,
        expected: `${expected} entries`,
        reason: `The energy gradient has ${size} components.`,
        fix: "Use a square matrix for each operator and one input per state component.",
      });
  }
  check("interconnection", interconnection.length, size * size);
  check("dissipation", dissipation.length, size * size);
  check("input", input.length, size);
  if (errors.length > 0) return { success: false, value: null, errors };

  const value: Float64Array = new Float64Array(size);
  let at: number = 0;
  for (let row: number = 0; row < size; ++row) {
    let sum: number = 0;
    for (let column: number = 0; column < size; ++column, ++at) {
      const entry: number = interconnection[at]! - dissipation[at]!;
      // An overflowing difference times zero would lose the overflow signal.
      if (overflowsBinary64(entry)) return rateOverflow(row);
      sum += entry * gradient[column]!;
      // Reject an overflowing product or sum before another term can cancel it.
      if (overflowsBinary64(sum)) return rateOverflow(row);
    }
    sum += input[row]!;
    if (overflowsBinary64(sum)) return rateOverflow(row);
    value[row] = sum;
  }
  return { success: true, value };
}
