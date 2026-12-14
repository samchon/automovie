import { readPchipSecants } from "./readPchipSecants";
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
  for (let node: number = 0; node < size; node++)
    for (let axis: number = 0; axis < 3; axis++) {
      const values: number[] = rows.map(
        (row: readonly (readonly number[])[]): number => row[node]![axis]!,
      );
      const ds: number[] = resolvePchipSlopes(
        widths,
        readPchipSecants(widths, values),
      );
      ds.forEach((d: number, i: number): void => {
        out[i]![node]![axis] = d;
      });
    }
  return out;
}
