import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { measurePchipSecant } from "./measurePchipSecant";
import { resolvePchipSlopes } from "./resolvePchipSlopes";

/**
 * Resolve the PCHIP slopes of corresponding three-component nodes in station
 * rows over prepared interval widths.
 *
 * There is one more row than widths, and every row holds as many nodes. Returns
 * null when a secant leaves binary64.
 */
export function resolvePchipRowSlopes(
  widths: readonly number[],
  rows: readonly (readonly (readonly number[])[])[],
): [number, number, number][][] | null {
  const out: [number, number, number][][] = rows.map(
    (row: readonly (readonly number[])[]): [number, number, number][] =>
      row.map((): [number, number, number] => [0, 0, 0]),
  );
  // Reuse two station-sized rows for all node components. Carry the previous
  // coordinate through each pass instead of materializing its entire column.
  const secants: number[] = new Array<number>(widths.length);
  const slopes: number[] = new Array<number>(rows.length);
  for (let node: number = 0; node < rows[0]!.length; ++node)
    for (let axis: number = 0; axis < 3; ++axis) {
      let previous: number = rows[0]![node]![axis]!;
      for (let i: number = 0; i < widths.length; ++i) {
        const next: number = rows[i + 1]![node]![axis]!;
        const secant: number = measurePchipSecant(previous, next, widths[i]!);
        if (overflowsBinary64(secant)) return null;
        secants[i] = secant;
        previous = next;
      }
      resolvePchipSlopes(widths, secants, slopes);
      for (let i: number = 0; i < rows.length; ++i)
        out[i]![node]![axis] = slopes[i]!;
    }
  return out;
}
