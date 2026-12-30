import { pchipSecant } from "./pchipSecant";
import { readPchipWidths } from "./readPchipWidths";
import { resolvePchipSlopes } from "./resolvePchipSlopes";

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
  const out: [number, number, number][][] = rows.map(
    (row: readonly (readonly number[])[]): [number, number, number][] =>
      row.map((): [number, number, number] => [0, 0, 0]),
  );
  // Reuse two station-sized rows for all node components. Carry the previous
  // coordinate through each pass instead of materializing its entire column.
  const secants: number[] = new Array<number>(widths.length);
  const slopes: number[] = new Array<number>(rows.length);
  for (let node: number = 0; node < size; ++node)
    for (let axis: number = 0; axis < 3; ++axis) {
      let previous: number = rows[0]![node]![axis]!;
      for (let i: number = 0; i < widths.length; ++i) {
        const next: number = rows[i + 1]![node]![axis]!;
        secants[i] = pchipSecant(previous, next, widths[i]!);
        previous = next;
      }
      resolvePchipSlopes(widths, secants, slopes);
      for (let i: number = 0; i < rows.length; ++i)
        out[i]![node]![axis] = slopes[i]!;
    }
  return out;
}
