import type { IAutoMovieModelBand } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IModelRow } from "./IModelRow";
import { sourceText } from "./sourceText";

const HALF_EPS: number = Number.EPSILON / 2;

/** Bound a row by summing each unsampled term at its two extrema. */
export function constrainDraw(
  name: string,
  band: IAutoMovieModelBand,
  rows: readonly IModelRow[],
  selected: ReadonlyMap<string, number>,
  active: ReadonlyMap<string, IAutoMovieModelBand>,
  indexed?: readonly {
    readonly row: IModelRow;
    readonly pos: number;
    readonly coefficient?: number;
    readonly state?: {
      prefixIndex: number;
      prefixLow: number;
      prefixHigh: number;
      prefixLowAbs: number;
      prefixHighAbs: number;
      prefixLowErr: number;
      prefixHighErr: number;
      readonly suffixLow: readonly number[];
      readonly suffixHigh: readonly number[];
      readonly suffixLowAbs: readonly number[];
      readonly suffixHighAbs: readonly number[];
      readonly suffixLowErr: readonly number[];
      readonly suffixHighErr: readonly number[];
    };
  }[],
): [number, number] {
  let { minimum, maximum } = band;
  const count: number = indexed ? indexed.length : rows.length;
  for (let r: number = 0; r < count; ++r) {
    const slot = indexed?.[r];
    const row: IModelRow = slot ? slot.row : rows[r]!;
    const entries = row.entries;
    const coeffErrors = row.coeffErrors;
    let coefficient: number | undefined;
    if (slot && entries) {
      coefficient = slot.coefficient ?? entries[slot.pos]?.[1];
    } else if (entries) {
      for (let i: number = 0; i < entries.length; ++i) {
        if (entries[i]![0] === name) {
          coefficient = entries[i]![1];
          break;
        }
      }
    } else coefficient = row.terms[name];
    if (!coefficient) continue;
    let low: number = 0;
    let high: number = 0;
    let lowAbs: number = 0;
    let highAbs: number = 0;
    let lowErr: number = 0;
    let highErr: number = 0;
    let termCount: number = 0;
    const state = slot?.state;
    const usedPrefixSuffix: boolean =
      state !== undefined &&
      entries !== undefined &&
      slot !== undefined &&
      slot.pos >= state.prefixIndex;
    if (usedPrefixSuffix && state && entries && slot) {
      while (state.prefixIndex < slot.pos) {
        const [other, factor] = entries[state.prefixIndex]!;
        const fixed: number | undefined = selected.get(other);
        const loVal: number = fixed ?? active.get(other)!.minimum;
        const hiVal: number = fixed ?? active.get(other)!.maximum;
        const a: number = factor * loVal;
        const b: number = factor * hiVal;
        const minVal: number = a < b ? loVal : hiVal;
        const maxVal: number = a > b ? loVal : hiVal;
        const minProd: number = a < b ? a : b;
        const maxProd: number = a > b ? a : b;
        const ce: number = coeffErrors?.[other] ?? 0;
        const absFactor: number = Math.abs(factor);
        state.prefixLow += minProd;
        state.prefixHigh += maxProd;
        state.prefixLowAbs += Math.abs(minProd);
        state.prefixHighAbs += Math.abs(maxProd);
        state.prefixLowErr += (absFactor * HALF_EPS + ce) * Math.abs(minVal);
        state.prefixHighErr += (absFactor * HALF_EPS + ce) * Math.abs(maxVal);
        state.prefixIndex += 1;
      }
      const next: number = slot.pos + 1;
      low = state.prefixLow + state.suffixLow[next]!;
      high = state.prefixHigh + state.suffixHigh[next]!;
      lowAbs = state.prefixLowAbs + state.suffixLowAbs[next]!;
      highAbs = state.prefixHighAbs + state.suffixHighAbs[next]!;
      lowErr = state.prefixLowErr + state.suffixLowErr[next]!;
      highErr = state.prefixHighErr + state.suffixHighErr[next]!;
      termCount = entries.length;
    }
    const needsDirect: boolean =
      !usedPrefixSuffix ||
      lowAbs === Infinity || highAbs === Infinity ||
      (lowAbs > 0 && Math.abs(low) < 0.25 * lowAbs) ||
      (highAbs > 0 && Math.abs(high) < 0.25 * highAbs);
    if (needsDirect) {
      low = 0;
      high = 0;
      lowAbs = 0;
      highAbs = 0;
      lowErr = 0;
      highErr = 0;
      if (entries) {
        termCount = entries.length;
        for (let i: number = 0; i < entries.length; ++i) {
          const [other, factor] = entries[i]!;
          if (other === name) continue;
          const fixed: number | undefined = selected.get(other);
          const loVal: number = fixed ?? active.get(other)!.minimum;
          const hiVal: number = fixed ?? active.get(other)!.maximum;
          const a: number = factor * loVal;
          const b: number = factor * hiVal;
          const minVal: number = a < b ? loVal : hiVal;
          const maxVal: number = a > b ? loVal : hiVal;
          const minProd: number = a < b ? a : b;
          const maxProd: number = a > b ? a : b;
          const ce: number = coeffErrors?.[other] ?? 0;
          const absFactor: number = Math.abs(factor);
          low += minProd;
          high += maxProd;
          lowAbs += Math.abs(minProd);
          highAbs += Math.abs(maxProd);
          lowErr += (absFactor * HALF_EPS + ce) * Math.abs(minVal);
          highErr += (absFactor * HALF_EPS + ce) * Math.abs(maxVal);
        }
      } else {
        const sortedKeys: string[] = Object.keys(row.terms).sort(compareCodeUnits);
        termCount = 1;
        for (const other of sortedKeys) {
          const factor: number | undefined = row.terms[other];
          if (other === name || !factor) continue;
          ++termCount;
          const fixed: number | undefined = selected.get(other);
          const loVal: number = fixed ?? active.get(other)!.minimum;
          const hiVal: number = fixed ?? active.get(other)!.maximum;
          const a: number = factor * loVal;
          const b: number = factor * hiVal;
          const minVal: number = a < b ? loVal : hiVal;
          const maxVal: number = a > b ? loVal : hiVal;
          const minProd: number = a < b ? a : b;
          const maxProd: number = a > b ? a : b;
          const ce: number = coeffErrors?.[other] ?? 0;
          const absFactor: number = Math.abs(factor);
          low += minProd;
          high += maxProd;
          lowAbs += Math.abs(minProd);
          highAbs += Math.abs(maxProd);
          lowErr += (absFactor * HALF_EPS + ce) * Math.abs(minVal);
          highErr += (absFactor * HALF_EPS + ce) * Math.abs(maxVal);
        }
      }
    }
    const selfCoeffErr: number = coeffErrors?.[name] ?? 0;
    const absCoeff: number = Math.abs(coefficient);
    const rawLower: number = ((row.minimum ?? -Infinity) - high) / coefficient;
    const rawUpper: number = ((row.maximum ?? Infinity) - low) / coefficient;
    const lowerOpen: boolean =
      row.minimum !== undefined && (row.open === "minimum" || row.open === "both");
    const upperOpen: boolean =
      row.maximum !== undefined && (row.open === "maximum" || row.open === "both");
    let lowBound: number = coefficient > 0 ? rawLower : rawUpper;
    let highBound: number = coefficient > 0 ? rawUpper : rawLower;
    const strictLow: boolean = coefficient > 0 ? lowerOpen : upperOpen;
    const strictHigh: boolean = coefficient > 0 ? upperOpen : lowerOpen;

    const rowError = (x: number, prod: number, lower: boolean): number =>
      (lower ? highErr + (row.minimumError ?? 0) : lowErr + (row.maximumError ?? 0)) +
      (absCoeff * HALF_EPS + selfCoeffErr) * Math.abs(x) +
      termCount * Number.EPSILON * ((lower ? highAbs : lowAbs) + Math.abs(prod));
    const checkRowMin = (x: number): boolean => {
      if (row.minimum === undefined) return true;
      const prod: number = coefficient * x;
      const total: number = high + prod;
      if (Math.abs(total) === Infinity) return total > row.minimum;
      const err: number = rowError(x, prod, true);
      return lowerOpen ? total > row.minimum + err : total >= row.minimum - err;
    };
    const checkRowMax = (x: number): boolean => {
      if (row.maximum === undefined) return true;
      const prod: number = coefficient * x;
      const total: number = low + prod;
      if (Math.abs(total) === Infinity) return total < row.maximum;
      const err: number = rowError(x, prod, false);
      return upperOpen ? total < row.maximum - err : total <= row.maximum + err;
    };
    const satisfiesLow = (x: number): boolean =>
      coefficient > 0 ? checkRowMin(x) : checkRowMax(x);
    const satisfiesHigh = (x: number): boolean =>
      coefficient > 0 ? checkRowMax(x) : checkRowMin(x);

    if (band.whole) {
      let intLow: number =
        strictLow && Math.floor(lowBound) === lowBound ? lowBound + 1 : Math.ceil(lowBound);
      let intHigh: number =
        strictHigh && Math.ceil(highBound) === highBound ? highBound - 1 : Math.floor(highBound);
      if (Number.isSafeInteger(intLow)) {
        if (!strictLow && satisfiesLow(intLow - 1)) intLow -= 1;
        else if (strictLow && !satisfiesLow(intLow)) intLow += 1;
      }
      if (Number.isSafeInteger(intHigh)) {
        if (!strictHigh && satisfiesHigh(intHigh + 1)) intHigh += 1;
        else if (strictHigh && !satisfiesHigh(intHigh)) intHigh -= 1;
      }
      minimum = Math.max(minimum, intLow);
      maximum = Math.min(maximum, intHigh);
    } else {
      if (!strictLow) {
        if (lowBound > minimum && satisfiesLow(minimum)) lowBound = minimum;
        else if (lowBound > maximum && satisfiesLow(maximum)) lowBound = maximum;
      }
      if (!strictHigh) {
        if (highBound < maximum && satisfiesHigh(maximum)) highBound = maximum;
        else if (highBound < minimum && satisfiesHigh(minimum)) highBound = minimum;
      }
      minimum = Math.max(minimum, lowBound);
      maximum = Math.min(maximum, highBound);
    }
    if (minimum <= maximum && (strictLow || strictHigh)) {
      // Map the excluded row boundary back into dimension units. Verify
      // the actual rounded sum even when the quotient itself was exact.
      const inward = (from: number, to: number, increasing: boolean): number => {
        const accepts = increasing ? satisfiesLow : satisfiesHigh;
        if (accepts(from)) return from;
        if (!accepts(to)) throw new RangeError(sourceText(row.reason));
        const lower: boolean = increasing === (coefficient > 0);
        const shift: number = rowError(from, coefficient * from, lower) / absCoeff;
        let outside: number = from;
        let inside: number = to;
        const guess: number = increasing ? from + shift : from - shift;
        if (increasing ? guess < to : guess > to) {
          const trial: number = adjacentFloat64(guess, increasing);
          if (accepts(trial)) inside = trial;
          else outside = trial;
        }
        // Cancellation can put the first admissible value many ulps
        // from the quotient. Bisect to adjacent representable values.
        while (true) {
          const delta: number = inside - outside;
          const middle: number = Math.abs(delta) === Infinity
            ? inside / 2 + outside / 2 : outside + delta / 2;
          if (middle === inside || middle === outside) return inside;
          if (accepts(middle)) inside = middle;
          else outside = middle;
        }
      };
      if (strictLow) {
        const next: number = inward(minimum, maximum, true);
        minimum = band.whole ? Math.ceil(next) : next;
      }
      if (strictHigh && minimum <= maximum) {
        const next: number = inward(maximum, minimum, false);
        maximum = band.whole ? Math.floor(next) : next;
      }
    }
    if (minimum > maximum) throw new RangeError(sourceText(row.reason));
  }
  return [minimum, maximum];
}
