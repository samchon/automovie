import type { IDivision } from "./IDivision";
import { trim } from "./trim";

/**
 * Pseudo-divide integer polynomials, scaling the dividend by positive factors
 * only.
 *
 * Positive factors keep the remainder's sign, as a Sturm sequence needs.
 */
export function divide(a: readonly bigint[], b: readonly bigint[]): IDivision {
  let remainder: bigint[] = [...a];
  let quotient: bigint[] = new Array<bigint>(
    Math.max(0, a.length - b.length + 1),
  ).fill(0n);
  const leading: bigint = b.at(-1)!;
  const magnitude: bigint = leading < 0n ? -leading : leading;
  while (remainder.length >= b.length) {
    const offset: number = remainder.length - b.length;
    const factor: bigint = remainder.at(-1)! * (leading < 0n ? -1n : 1n);
    quotient = quotient.map((value: bigint): bigint => value * magnitude);
    quotient[offset] = quotient[offset]! + factor;
    remainder = remainder.map(
      (value: bigint, i: number): bigint =>
        value * magnitude - factor * (b[i - offset] ?? 0n),
    );
    trim(remainder);
  }
  return { quotient: trim(quotient), remainder };
}
