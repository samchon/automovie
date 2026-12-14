/**
 * Resolve strictly positive interval widths between increasing coordinates.
 */
export function readPchipWidths(coordinates: readonly number[]): number[] {
  if (coordinates.length < 2)
    throw new Error("At least two spline coordinates required");
  const widths: number[] = coordinates
    .slice(1)
    .map(
      (coordinate: number, i: number): number => coordinate - coordinates[i]!,
    );
  if (widths.some((width: number): boolean => width <= 0))
    throw new Error("Increasing spline coordinates required");
  return widths;
}
