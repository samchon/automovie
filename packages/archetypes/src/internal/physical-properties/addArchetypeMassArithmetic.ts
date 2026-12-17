import type { IArchetypeMassArithmeticDyadic } from "./IArchetypeMassArithmeticDyadic";

/**
 * Exact aligned sum; zero terms do not enlarge the alignment span.
 */
export function addArchetypeMassArithmetic(
  terms: readonly IArchetypeMassArithmeticDyadic[],
): IArchetypeMassArithmeticDyadic {
  const nonzero: IArchetypeMassArithmeticDyadic[] = terms.filter(
    (term: IArchetypeMassArithmeticDyadic): boolean => term.significand !== 0n,
  );
  if (nonzero.length === 0) return { significand: 0n, exponent: 0 };
  let exponent: number = nonzero[0]!.exponent;
  for (const term of nonzero) exponent = Math.min(exponent, term.exponent);
  let integer: bigint = 0n;
  for (const term of nonzero)
    integer += term.significand << BigInt(term.exponent - exponent);
  return { significand: integer, exponent };
}
