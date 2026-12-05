/** Read, for each text, the position of the first text equal to it. */
export function firstOccurrences(texts: readonly string[]): number[] {
  const order: number[] = [...texts.keys()].sort(
    (a: number, b: number): number =>
      texts[a]! < texts[b]! ? -1 : texts[a]! > texts[b]! ? 1 : a - b,
  );
  const first: number[] = new Array<number>(texts.length);
  for (const [at, text] of order.entries())
    first[text] =
      at > 0 && texts[order[at - 1]!] === texts[text]
        ? first[order[at - 1]!]!
        : text;
  return first;
}
