import { CELL_CUT_BOUNDS } from "./CELL_CUT_BOUNDS";
import { CELL_CUT_HEIGHT } from "./CELL_CUT_HEIGHT";
import type { ICellCutPlanes } from "./ICellCutPlanes";

/**
 * Tell how the surface in one cell lies to the area that was swept.
 *
 * @param section Heights of its corners, five numbers each.
 * @returns `"in"` where all of it was swept and `"out"` where nothing was, or the height whose bound goes through it and has to divide the cell first.
 */
export function findSectionBound(
  section: readonly number[],
  inward: ICellCutPlanes.IInward | null,
): "in" | "out" | number {
  const { End, Begin, First, Second } = CELL_CUT_HEIGHT;
  const [low, high]: readonly [number[], number[]] = [
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
  ];
  for (const [at, height] of section.entries()) {
    low[at % 5] = Math.min(low[at % 5]!, height);
    high[at % 5] = Math.max(high[at % 5]!, height);
  }
  // Nothing of the section lies within a bound.
  const misses = (bound: number): boolean => (bound === End ? low[bound] : high[bound]) ===
    0;
  if (inward === null) {
    // Swept is what lies behind one of both edges and before the other one.
    const ahead: boolean = low[End] === 0 && low[Begin] === 0;
    const behind: boolean = high[End] === 0 && high[Begin] === 0;
    if (misses(First) || misses(Second) || ahead || behind) return "out";
  } else {
    const { edge, way } = inward;
    if (
      misses(edge === End ? Begin : End) ||
      misses(way === First ? Second : First) ||
      (misses(edge) &&
      misses(way))
    )
      return "out";
  }
  return CELL_CUT_BOUNDS.find((bound) => low[bound]! < 0 && high[bound]! > 0) ??
    "in";
}
