import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import type { ILoftChart } from "./ILoftChart";

/** Sort the triangles of a loft by the cells between its rings, so that a place on it needs no search. */
export function prepareLoftChart(solid: ILoftSolid): ILoftChart {
  const { charts, period, triangles } = solid;
  const count: number = charts.length / 2;
  const tip: number = period === 0 ? 1 : 0;
  let wide: number = 1;
  while (
    tip + wide < count - tip &&
    charts[2 *
    (tip +
    wide)] === charts[2 *
    tip]
  )
    ++wide;
  const rings: number = (count - 2 * tip) / wide;
  const rows: number = tip ? rings + 1 : rings;
  // Lower row, column and place in the cell of every triangle.
  const spots: Int32Array = new Int32Array(triangles.length);
  const filled: Uint8Array = new Uint8Array(wide);
  for (let k: number = 0; k < triangles.length; k += 3) {
    let low: number = Infinity;
    let high: number = -Infinity;
    let one: number = -1;
    let two: number = -1;
    for (let i: number = 0; i < 3; ++i) {
      const id: number = triangles[k + i]! - tip;
      const row: number = Math.floor(id / wide);
      low = Math.min(low, row);
      high = Math.max(high, row);
      if (tip && (row < 0 || row >= rings)) continue;
      const column: number = id - row * wide;
      if (one < 0) one = column;
      else if (column !== one) two = column;
    }
    // The last row of a ring lies between its last and its first sketch.
    if (!tip && low === 0 && high === rings - 1 && rings > 2) low = high;
    const column: number = two === (one + 1) % wide ? one : two;
    let lower: number = 0;
    for (let i: number = 0; i < 3; ++i)
      if (Math.floor((triangles[k + i]! - tip) / wide) === low) ++lower;
    spots[k] = low + tip;
    spots[k + 1] = column;
    spots[k + 2] = tip && (low < 0 || high >= rings) || lower === 2 ? 0 : 1;
    filled[column] = 1;
  }
  const columns: number[] = [];
  const order: Int32Array = new Int32Array(wide);
  for (let c: number = 0; c < wide; ++c)
    if (filled[c]) {
      order[c] = columns.length;
      columns.push(c);
    }
  const faces: Int32Array = new Int32Array(2 * rows * columns.length).fill(-1);
  for (let k: number = 0; k < triangles.length; k += 3)
    faces[2 * (spots[k]! * columns.length +
      order[spots[k +
      1]!]!) +
      spots[k +
      2]!] =
      k / 3;
  const stations: Float64Array = new Float64Array(rows + 1);
  for (let r: number = 0; r < rings; ++r)
    stations[r +
    tip] = charts[2 *
    (tip +
    r * wide)]!;
  if (tip) stations[0] = charts[0]!;
  stations[rows] = tip ? charts[2 * (count - 1)]! : period;
  return {
    solid,
    stations,
    wide,
    faces,
    turns: Float64Array.from([
      ...columns.map((c) => charts[2 * (tip + c) + 1]!),
      1,
    ]),
    columns: Int32Array.from(columns),
  };
}
