import { gcd } from "../motionKeyFraction/gcd";

/**
 * Divide a polynomial by its positive content.
 *
 * Returns the input itself when the content is one, as in FLINT's primitive
 * remainder sequence.
 *
 * @reference [FLINT](https://github.com/flintlib/flint): the unchanged primitive
 * polynomial, its principle alone
 */
export function primitive(polynomial: bigint[]): bigint[] {
  let content: bigint = 0n;
  for (const coefficient of polynomial) {
    content = gcd(content, coefficient);
    if (content === 1n) return polynomial;
  }
  return polynomial.map((coefficient: bigint): bigint => coefficient / content);
}
