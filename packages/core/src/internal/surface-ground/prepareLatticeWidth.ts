/**
 * Prepare a lattice for the represented width of its cells. Extrapolated height
 * is clamped.
 */
export function prepareLatticeWidth(
  origin: number,
  spacing: number,
  count: number,
): (point: number, index: number) => number {
  return (point: number, index: number): number => {
    const from: number = origin + index * spacing;
    const to: number = origin + (index + 1) * spacing;
    return count <= 1 || from >= to || point < from || point > to
      ? 0
      : to - from;
  };
}
