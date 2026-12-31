import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { measurePchipSecant } from "./measurePchipSecant";
import { resolvePchipInteriorSlope } from "./resolvePchipInteriorSlope";

/**
 * Resolve the PCHIP slopes of corresponding three-component nodes in station
 * rows that close on themselves.
 *
 * Width `i` leads from row `i` to the next one, and the last width returns to
 * the first row. Every station then lies between two intervals, so no end rule
 * applies. Returns null when a secant leaves binary64.
 */
export function resolvePchipPeriodicRowSlopes(
  widths: readonly number[],
  rows: readonly (readonly (readonly number[])[])[],
): [number, number, number][][] | null {
  const out: [number, number, number][][] = rows.map(
    (row: readonly (readonly number[])[]): [number, number, number][] =>
      row.map((): [number, number, number] => [0, 0, 0]),
  );
  const last: number = rows.length - 1;
  for (let node: number = 0; node < rows[0]!.length; ++node)
    for (let axis: number = 0; axis < 3; ++axis) {
      const first: number = rows[0]![node]![axis]!;
      // The closing secant precedes the first station and follows the last.
      const closing: number = measurePchipSecant(rows[last]![node]![axis]!, first, widths[last]!);
      if (overflowsBinary64(closing)) return null;
      let value: number = first;
      let width: number = widths[last]!;
      let secant: number = closing;
      for (let i: number = 0; i <= last; ++i) {
        const nextWidth: number = widths[i]!;
        let nextSecant: number = closing;
        if (i < last) {
          const next: number = rows[i + 1]![node]![axis]!;
          nextSecant = measurePchipSecant(value, next, nextWidth);
          if (overflowsBinary64(nextSecant)) return null;
          value = next;
        }
        out[i]![node]![axis] = resolvePchipInteriorSlope(width, nextWidth, secant, nextSecant);
        width = nextWidth;
        secant = nextSecant;
      }
    }
  return out;
}
