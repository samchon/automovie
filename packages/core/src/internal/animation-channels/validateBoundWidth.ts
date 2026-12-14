/** Refuse a bound authored past the channel value's width. */
export function validateBoundWidth(
  bounds: (number | null)[] | null,
  key: string,
  side: "min" | "max",
  width: number,
): void {
  if (bounds === null) return;
  for (let i: number = 0; i < bounds.length; ++i) {
    const bound: number | null | undefined = bounds[i];
    if (bound === null) continue;
    if (i >= width)
      throw new Error(
        `channel limit "${key}" ${side}[${i}] is outside value width ${width}, but was ${bound}`,
      );
  }
}
