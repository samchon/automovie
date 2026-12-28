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
    const rawLower: number = ((row.minimum ?? -Infinity) - high) / coefficient;
    const rawUpper: number = ((row.maximum ?? Infinity) - low) / coefficient;
    const lowerOpen: boolean =
      row.minimum !== undefined && (row.open === "minimum" || row.open === "both");
    const upperOpen: boolean =
      row.maximum !== undefined && (row.open === "maximum" || row.open === "both");
    const lowBound: number = coefficient > 0 ? rawLower : rawUpper;
    const highBound: number = coefficient > 0 ? rawUpper : rawLower;
    const strictLow: boolean = coefficient > 0 ? lowerOpen : upperOpen;
    const strictHigh: boolean = coefficient > 0 ? upperOpen : lowerOpen;
    if (band.whole) {
      const intLow: number =
        strictLow && Math.floor(lowBound) === lowBound ? lowBound + 1 : Math.ceil(lowBound);
      const intHigh: number =
        strictHigh && Math.ceil(highBound) === highBound ? highBound - 1 : Math.floor(highBound);
      minimum = Math.max(minimum, intLow);
      maximum = Math.min(maximum, intHigh);
    } else {
      minimum = Math.max(minimum, lowBound);
      maximum = Math.min(maximum, highBound);
    }
    if (minimum > maximum) throw new RangeError(sourceText(row.reason));
  }
  return [minimum, maximum];
}
