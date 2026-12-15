/**
 * Divide a polynomial by its positive content.
 *
 * Returns the input itself when the content is one, as in FLINT's primitive
 * remainder sequence.
 */
export function primitive(polynomial: bigint[]): bigint[] {
  let content: bigint = 0n;
  for (const coefficient of polynomial) {
    let remainder: bigint = coefficient;
    while (remainder !== 0n) {
      const next: bigint = content % remainder;
      content = remainder;
      remainder = next;
    }
    if (content === 1n || content === -1n) return polynomial;
  }
  if (content < 0n) content = -content;
  return polynomial.map((coefficient: bigint): bigint => coefficient / content);
}
