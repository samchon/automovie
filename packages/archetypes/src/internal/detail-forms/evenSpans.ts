/**
 * Equal pieces side by side across a cell, from -0.5 to 0.5.
 *
 * @param share How much of its own place each piece takes.
 */
export function evenSpans(
  count: number,
  share: number,
): readonly (readonly [from: number, to: number])[] {
  return Array.from({ length: count }, (_, i) => {
    const middle: number = (i + 0.5) / count - 0.5;
    return [middle - share / 2 / count, middle + share / 2 / count] as const;
  });
}
