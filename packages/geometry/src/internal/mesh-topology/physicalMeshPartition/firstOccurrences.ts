/** Read, for each text, the position of the first text equal to it. */
export function firstOccurrences(texts: readonly string[]): number[] {
  const seen: Map<string, number> = new Map();
  const first: number[] = new Array<number>(texts.length);
  for (let i: number = 0; i < texts.length; ++i) {
    const text: string = texts[i]!;
    const existing: number | undefined = seen.get(text);
    if (existing === undefined) {
      seen.set(text, i);
      first[i] = i;
    } else {
      first[i] = existing;
    }
  }
  return first;
}
