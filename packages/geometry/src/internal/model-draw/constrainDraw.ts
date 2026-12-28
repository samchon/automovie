import type { IAutoMovieModelBand } from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IModelRow } from "./IModelRow";
import { sourceText } from "./sourceText";

/** Bound a row by summing each unsampled term at its two extrema. */
export function constrainDraw(
  name: string,
  band: IAutoMovieModelBand,
  rows: readonly IModelRow[],
  selected: ReadonlyMap<string, number>,
  active: ReadonlyMap<string, IAutoMovieModelBand>,
): [number, number] {
  let { minimum, maximum } = band;
  for (const row of rows) {
    let coefficient: number | undefined;
    if (row.entries) {
      for (let i: number = 0; i < row.entries.length; ++i) {
        if (row.entries[i]![0] === name) {
          coefficient = row.entries[i]![1];
          break;
        }
      }
    } else coefficient = row.terms[name];
    if (!coefficient) continue;
    let low: number = 0;
    let high: number = 0;
    if (row.entries) {
      for (let i: number = 0; i < row.entries.length; ++i) {
        const [other, factor] = row.entries[i]!;
        if (other === name) continue;
        const fixed: number | undefined = selected.get(other);
        const a: number = factor * (fixed ?? active.get(other)!.minimum);
        const b: number = factor * (fixed ?? active.get(other)!.maximum);
        low += a < b ? a : b;
        high += a > b ? a : b;
      }
    } else {
      for (const other of Object.keys(row.terms).sort(compareCodeUnits)) {
        const factor: number | undefined = row.terms[other];
        if (other === name || !factor) continue;
        const fixed: number | undefined = selected.get(other);
        const a: number = factor * (fixed ?? active.get(other)!.minimum);
        const b: number = factor * (fixed ?? active.get(other)!.maximum);
        low += a < b ? a : b;
        high += a > b ? a : b;
      }
    }
    const lower: number = ((row.minimum ?? -Infinity) - high) / coefficient;
    const upper: number = ((row.maximum ?? Infinity) - low) / coefficient;
    minimum = Math.max(minimum, Math.min(lower, upper));
    maximum = Math.min(maximum, Math.max(lower, upper));
    if (band.whole) {
      minimum = Math.ceil(minimum);
      maximum = Math.floor(maximum);
    }
    if (minimum > maximum) throw new RangeError(sourceText(row.reason));
  }
  return [minimum, maximum];
}
