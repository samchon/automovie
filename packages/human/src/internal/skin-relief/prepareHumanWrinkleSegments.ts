import type { IHumanWrinkleCurve } from "./IHumanWrinkleCurve";

/**
 * Index the segments that can affect a wrinkle sample. The closest segment
 * must be within the curve's reach. Other segments can still affect its
 * blended arc length up to another `blend` millimetres away.
 *
 * Each pair gives the curve and segment indices in the original order.
 */
export function prepareHumanWrinkleSegments(
  curves: readonly IHumanWrinkleCurve[],
  blend: number,
): (across: number, up: number) => readonly number[] | undefined {
  if (!curves.length) return () => undefined;
  let left: number = Infinity;
  let right: number = -Infinity;
  let bottom: number = Infinity;
  let top: number = -Infinity;
  for (const c of curves) {
    left = Math.min(left, c.low[0]);
    right = Math.max(right, c.high[0]);
    bottom = Math.min(bottom, c.low[1]);
    top = Math.max(top, c.high[1]);
  }
  const columns: number = Math.floor((right - left) / CELL) + 1;
  const rows: number = Math.floor((top - bottom) / CELL) + 1;
  // Each cell lists `[curve, segment]` pairs, the segments of a curve together.
  const grid: (number[] | undefined)[] = new Array<number[] | undefined>(
    columns * rows,
  );
  for (let index: number = 0; index < curves.length; ++index) {
    const c: IHumanWrinkleCurve = curves[index]!;
    const count: number = c.along.length;
    const segLimit: number = Math.max(1, count - 1);
    const reach: number = c.reach + (segLimit > 1 ? blend : 0);
    for (let k: number = 0; k < segLimit; ++k) {
      const kNext: number = k + 1 < count ? k + 1 : count - 1;
      const ax: number = c.points[2 * k]!;
      const ay: number = c.points[2 * k + 1]!;
      const bx: number = c.points[2 * kNext]!;
      const by: number = c.points[2 * kNext + 1]!;
      const x0: number = Math.floor((Math.min(ax, bx) - reach - left) / CELL);
      const x1: number = Math.floor((Math.max(ax, bx) + reach - left) / CELL);
      const y0: number = Math.floor((Math.min(ay, by) - reach - bottom) / CELL);
      const y1: number = Math.floor((Math.max(ay, by) + reach - bottom) / CELL);
      for (let y: number = Math.max(0, y0); y <= Math.min(rows - 1, y1); ++y)
        for (
          let x: number = Math.max(0, x0);
          x <= Math.min(columns - 1, x1);
          ++x
        )
          (grid[y * columns + x] ??= []).push(index, k);
    }
  }
  return (across, up) => {
    const column: number = Math.floor((across - left) / CELL);
    const row: number = Math.floor((up - bottom) / CELL);
    if (column < 0 || row < 0 || column >= columns || row >= rows)
      return undefined;
    return grid[row * columns + column];
  };
}

/** Cell of the acceleration grid, millimetres. */
const CELL: number = 3;
