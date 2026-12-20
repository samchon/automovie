/** Convert finite ordered stations to the segment secants. */
export function readPchipSecants(
  widths: readonly number[],
  values: readonly number[],
): number[] {
  return widths.map(
    (width: number, i: number): number => (values[i + 1]! - values[i]!) / width,
  );
}
