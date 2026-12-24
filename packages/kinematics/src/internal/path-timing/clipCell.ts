import type { ITimingRow } from "./ITimingRow";

/** The part of a convex polygon of squared rates that keeps a row. */
export function clipCell(
  corners: readonly (readonly [number, number])[],
  { left, right }: ITimingRow,
): readonly (readonly [number, number])[] {
  const over: number[] = corners.map(
    ([x, y]: readonly [number, number]): number => left * x + right * y - 1,
  );
  if (over.every((excess: number): boolean => excess <= 0)) return corners;
  const kept: (readonly [number, number])[] = [];
  corners.forEach((corner: readonly [number, number], at: number): void => {
    const after: number = (at + 1) % corners.length;
    if (over[at] <= 0) kept.push(corner);
    if (over[at] * over[after] >= 0) return;
    const share: number = over[at] / (over[at] - over[after]);
    kept.push([
      corner[0] + share * (corners[after][0] - corner[0]),
      corner[1] + share * (corners[after][1] - corner[1]),
    ]);
  });
  return kept;
}
