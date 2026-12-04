import { AutoMovieEngineMath } from "@automovie/engine";

import { HIGH } from "./HIGH";
import { quotient } from "./quotient";
import { add } from "./add";
import type { IDyadic } from "./IDyadic";
import { ONE } from "./ONE";

/**
 * Sum finite signed contributions, using exact arithmetic at the overflow
 * boundary.
 * Parameter values: Contributions in their physical accumulation order.
 * Returns: Their sum; true final overflow is infinite.
 */
export function sum(values: readonly number[]): number {
  let result: number = 0;
  for (const value of values) {
    result += value;
  }
  return Math.abs(result) < HIGH
    ? result
    : quotient(
        add(
          values.map((value: number): IDyadic =>
            AutoMovieEngineMath.decomposeFiniteBinary64(value),
          ),
        ),
        ONE,
      );
}
