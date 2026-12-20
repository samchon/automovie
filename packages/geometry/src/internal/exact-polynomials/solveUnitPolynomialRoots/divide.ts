import type { IDivision } from "./IDivision";
import { pseudoRemainder } from "./pseudoRemainder";
import { trim } from "./trim";

/**
 * Pseudo-divide integer polynomials, scaling the dividend by positive factors
 * only.
 *
 * Positive factors keep the remainder's sign, as a Sturm sequence needs.
 */
export function divide(a: readonly bigint[], b: readonly bigint[]): IDivision {
  const quotient: bigint[] = new Array<bigint>(
    Math.max(0, a.length - b.length + 1),
  ).fill(0n);
  const remainder: bigint[] = pseudoRemainder(a, b, quotient);
  return { quotient: trim(quotient), remainder };
}
