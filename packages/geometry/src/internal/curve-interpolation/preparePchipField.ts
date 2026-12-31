import type { AutoMovieGeometryPchipField64 } from "../../geometry/curve/AutoMovieGeometryPchipField64";
import type { IPchipField } from "./IPchipField";
import { pchipSecant } from "./pchipSecant";
import { readPchipWidths } from "./readPchipWidths";
import { resolvePchipPowers } from "./resolvePchipPowers";
import { resolvePchipSlopes } from "./resolvePchipSlopes";

/**
 * Resolve componentwise Fritsch–Butland slopes over finite increasing supports
 * with equal nonempty component rows, apply supplied slope rows, and resolve
 * each interval's powers.
 */
export function preparePchipField(
  x: readonly number[],
  y: readonly (readonly number[])[],
  derivatives?: AutoMovieGeometryPchipField64.Derivatives,
): IPchipField {
  const widths: number[] = readPchipWidths(x);
  const dimension: number | undefined = y[0]?.length;
  if (x.length !== y.length || dimension === undefined || dimension === 0)
    throw new Error("PCHIP supports required");
  for (const row of y)
    if (row.length !== dimension)
      throw new Error("Matching PCHIP supports required");
  function copyRow(row: readonly number[]): number[] {
    if (row.length !== dimension)
      throw new Error("PCHIP derivative rows must match the components");
    return Array.from(row);
  }
  let resolved: number[][];
  const m: number[][] = [];
  if (derivatives?.type === "stations") {
    if (derivatives.rows.length !== x.length)
      throw new Error("PCHIP derivatives need one row per station");
    resolved = derivatives.rows.map(copyRow);
  } else {
    const start: number[] | undefined =
      derivatives?.start === undefined ? undefined : copyRow(derivatives.start);
    const end: number[] | undefined =
      derivatives?.end === undefined ? undefined : copyRow(derivatives.end);
    for (let i: number = 0; i < widths.length; ++i)
      m.push(y[i]!.map((value: number, k: number): number =>
        pchipSecant(value, y[i + 1]![k]!, widths[i]!),
      ));
    resolved = x.map((): number[] => new Array<number>(dimension));
    const secants: number[] = new Array<number>(widths.length);
    const slopes: number[] = new Array<number>(x.length);
    for (let k: number = 0; k < dimension; ++k) {
      for (let i: number = 0; i < widths.length; ++i) secants[i] = m[i]![k]!;
      resolvePchipSlopes(widths, secants, slopes, start?.[k], end?.[k]);
      for (let i: number = 0; i < slopes.length; ++i) resolved[i]![k] = slopes[i]!;
    }
  }
  return {
    derivatives: resolved,
    coefficients: widths.map((width: number, i: number): number[][] =>
      y[i]!.map((value: number, k: number): number[] =>
        resolvePchipPowers(
          width,
          m[i]?.[k] ?? pchipSecant(value, y[i + 1]![k]!, width),
          value,
          resolved[i]![k]!,
          resolved[i + 1]![k]!,
        ),
      ),
    ),
  };
}
