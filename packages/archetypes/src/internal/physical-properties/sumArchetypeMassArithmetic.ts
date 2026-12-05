import { AutoMovieEngineMath } from "@automovie/engine";

import { ARCHETYPE_MASS_ARITHMETIC_HIGH } from "./ARCHETYPE_MASS_ARITHMETIC_HIGH";
import { quotientArchetypeMassArithmetic } from "./quotientArchetypeMassArithmetic";
import { addArchetypeMassArithmetic } from "./addArchetypeMassArithmetic";
import type { IArchetypeMassArithmeticDyadic } from "./IArchetypeMassArithmeticDyadic";
import { ARCHETYPE_MASS_ARITHMETIC_ONE } from "./ARCHETYPE_MASS_ARITHMETIC_ONE";

/**
 * Sum finite signed contributions, using exact arithmetic at the overflow
 * boundary.
 * Parameter values: Contributions in their physical accumulation order.
 * Returns: Their sum; true final overflow is infinite.
 */
export function sumArchetypeMassArithmetic(values: readonly number[]): number {
  let result: number = 0;
  for (const value of values) {
    result += value;
  }
  return Math.abs(result) < ARCHETYPE_MASS_ARITHMETIC_HIGH
    ? result
    : quotientArchetypeMassArithmetic(
        addArchetypeMassArithmetic(
          values.map((value: number): IArchetypeMassArithmeticDyadic =>
            AutoMovieEngineMath.decomposeFiniteBinary64(value),
          ),
        ),
        ARCHETYPE_MASS_ARITHMETIC_ONE,
      );
}
