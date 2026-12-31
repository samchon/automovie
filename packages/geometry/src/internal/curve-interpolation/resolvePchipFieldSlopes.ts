import { readPchipWidths } from "./readPchipWidths";
import { resolvePchipRowSlopes } from "./resolvePchipRowSlopes";

/**
 * Apply scalar slope resolution to corresponding three-component nodes in
 * each station row.
 */
export function resolvePchipFieldSlopes(
  xs: readonly number[],
  rows: readonly (readonly (readonly number[])[])[],
): [number, number, number][][] {
  const widths: number[] = readPchipWidths(xs);
  const size: number | undefined = rows[0]?.length;
  if (rows.length !== xs.length || size === undefined || size === 0)
    throw new Error("Matching spline field rows required");
  for (const row of rows) {
    if (row.length !== size)
      throw new Error("Matching spline field rows required");
    for (const node of row)
      if (node.length !== 3)
        throw new Error("Three-component spline nodes required");
  }
  const slopes: [number, number, number][][] | null = resolvePchipRowSlopes(widths, rows);
  if (slopes === null) throw new Error("Spline secants must be finite");
  return slopes;
}
