/** Refuse a component whose lower bound exceeds its upper bound. */
export function validateOrderedBounds(
  min: (number | null)[] | null,
  max: (number | null)[] | null,
  key: string,
): void {
  if (min === null || max === null) return;
  const length: number = Math.max(min.length, max.length);
  for (let i: number = 0; i < length; ++i) {
    const lo: number | null = min[i] ?? null;
    const hi: number | null = max[i] ?? null;
    if (lo !== null && hi !== null && lo > hi)
      throw new Error(
        `channel limit "${key}" min[${i}] must be <= max[${i}], but was ${lo} > ${hi}`,
      );
  }
}
