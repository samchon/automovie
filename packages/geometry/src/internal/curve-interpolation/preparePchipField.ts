import type { AutoMovieGeometryPchipField64 } from "../../geometry/curve/AutoMovieGeometryPchipField64";
import type { IPchipField } from "./IPchipField";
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
  const m: number[][] = widths.map((width: number, i: number): number[] =>
    y[i]!.map((v: number, k: number): number => (y[i + 1]![k]! - v) / width),
  );
  const columns: number[][] = y[0]!.map((_: number, k: number): number[] =>
    resolvePchipSlopes(
      widths,
      m.map((row: number[]): number => row[k]!),
    ),
  );
  const resolved: number[][] = x.map((_: number, i: number): number[] =>
    columns.map((column: number[]): number => column[i]!),
  );
  function replace(index: number, row: readonly number[]): void {
    if (row.length !== dimension)
      throw new Error("PCHIP derivative rows must match the components");
    resolved[index] = Array.from(row);
  }
  if (derivatives !== undefined) {
    switch (derivatives.type) {
      case "stations":
        if (derivatives.rows.length !== x.length)
          throw new Error("PCHIP derivatives need one row per station");
        for (let i: number = 0; i < x.length; ++i)
          replace(i, derivatives.rows[i]!);
        break;
      case "endpoints":
        if (derivatives.start !== undefined) replace(0, derivatives.start);
        if (derivatives.end !== undefined)
          replace(x.length - 1, derivatives.end);
        break;
    }
  }
  return {
    derivatives: resolved,
    coefficients: widths.map((width: number, i: number): number[][] =>
      y[0]!.map((_: number, k: number): number[] =>
        resolvePchipPowers(
          width,
          m[i]![k]!,
          y[i]![k]!,
          resolved[i]![k]!,
          resolved[i + 1]![k]!,
        ),
      ),
    ),
  };
}
