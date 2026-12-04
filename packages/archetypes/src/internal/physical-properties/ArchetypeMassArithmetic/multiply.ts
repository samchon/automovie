import type { Reader } from "./Reader";
import type { IDyadic } from "./IDyadic";

/**
 * Exact fixed-factor product.
 */
export function multiply(values: readonly number[], read: Reader): IDyadic {
  let integer: bigint = 1n;
  let exponent: number = 0;
  for (const value of values) {
    const term: IDyadic = read(value);
    integer *= term.significand;
    exponent += term.exponent;
  }
  return { significand: integer, exponent };
}
