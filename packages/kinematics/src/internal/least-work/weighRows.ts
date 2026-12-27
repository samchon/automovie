import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";

/**
 * Find the number of which most is missing at a second, counted in its tolerance.
 *
 * A place and a rotation vector each have one tolerance. Weigh the length of each
 * vector of excesses separately, so turning the frame cannot hide a missed hold.
 */
export function weighRows(
  second: number,
  rows: readonly ISampledRow[],
): ISampled {
  let found: ISampled = { second, rows, worst: null, remains: 0, weight: 0 };
  let place: IVectorError | undefined;
  let turn: IVectorError | undefined;
  for (const row of rows) {
    const remains: number = row.value > row.most
      ? row.value - row.most
      : Math.min(row.value - row.least, 0);
    const weight: number = Math.abs(remains) / row.tolerance;
    if (found.worst === null || weight > found.weight)
      found = { second, rows, worst: row, remains, weight };
    if (remains === 0 || rows.length === 1) continue;
    const { part, unit } = row;
    let vector: IVectorError;
    if (unit === "m" && (part === "x" || part === "y" || part === "z")) {
      place ??=
        { count: 0, squared: 0, weight: 0, worst: row, largest: -1, sign: 1 };
      vector = place;
    } else if (
      unit === "deg" &&
      (part === "turnX" ||
      part === "turnY" ||
      part === "turnZ")
    ) {
      turn ??=
        { count: 0, squared: 0, weight: 0, worst: row, largest: -1, sign: 1 };
      vector = turn;
    } else continue;
    ++vector.count;
    vector.squared += remains * remains;
    vector.weight += weight * weight;
    if (weight > vector.largest) {
      vector.worst = row;
      vector.largest = weight;
      vector.sign = remains < 0 ? -1 : 1;
    }
  }
  if (place !== undefined) weigh(place);
  if (turn !== undefined) weigh(turn);
  return found;

  function weigh(vector: IVectorError): void {
    if (vector.count < 2) return;
    const weight: number = Math.sqrt(vector.weight);
    if (weight > found.weight)
      found =
        { second, rows, worst: vector.worst, remains: vector.sign * Math.sqrt(vector.squared), weight };
  }
}

interface IVectorError {
  count: number;
  squared: number;
  weight: number;
  worst: ISampledRow;
  largest: number;
  sign: number;
}
