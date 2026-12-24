/**
 * Keep an omitted count with the renderer's default. The renderer refuses a
 * count whose picture the graphics device cannot hold.
 */
export function readSupersample(
  value: string | undefined,
): { supersample?: number } {
  if (value === undefined) return {};
  const count: number = Number(value);
  if (!/^\d+$/u.test(value) || !Number.isSafeInteger(count) || count < 1)
    throw new Error(
      `--supersample needs a whole number of samples per side, 1 or more; received ${value}`,
    );
  return { supersample: count };
}
