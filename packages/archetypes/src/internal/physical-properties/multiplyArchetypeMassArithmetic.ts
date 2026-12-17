import type { ArchetypeMassArithmeticReader } from "./ArchetypeMassArithmeticReader";
import type { IArchetypeMassArithmeticDyadic } from "./IArchetypeMassArithmeticDyadic";

/**
 * Exact fixed-factor product.
 */
export function multiplyArchetypeMassArithmetic(
  values: readonly number[],
  read: ArchetypeMassArithmeticReader,
): IArchetypeMassArithmeticDyadic {
  let integer: bigint = 1n;
  let exponent: number = 0;
  for (const value of values) {
    const term: IArchetypeMassArithmeticDyadic = read(value);
    integer *= term.significand;
    exponent += term.exponent;
  }
  return { significand: integer, exponent };
}
