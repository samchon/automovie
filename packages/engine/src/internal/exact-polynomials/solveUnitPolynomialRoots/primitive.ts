/** FLINT's primitive remainder sequence divides out positive content. */
export function primitive(polynomial: bigint[]): bigint[] {
  let content: bigint = 0n;
  for (const coefficient of polynomial) {
    let remainder: bigint = coefficient;
    while (remainder !== 0n)
      [content, remainder] = [remainder, content % remainder];
    if (content === 1n || content === -1n) return polynomial;
  }
  if (content < 0n) content = -content;
  return polynomial.map((coefficient: bigint): bigint => coefficient / content);
}
