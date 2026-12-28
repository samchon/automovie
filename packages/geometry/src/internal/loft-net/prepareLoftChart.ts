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
    charts[2 * (tip + wide)] === charts[2 * tip] &&
    charts[2 * (tip + wide) + 1]! >= charts[2 * (tip + wide - 1) + 1]!
  )
    ++wide;
  const rings: number = (count - 2 * tip) / wide;
  const rawRows: number = tip ? rings + 1 : rings;
  // Lower row, column and place in the cell of every triangle.
  const spots: Int32Array = new Int32Array(triangles.length);
  const filledRows: Uint8Array = new Uint8Array(rawRows);
  const filledColumns: Uint8Array = new Uint8Array(wide);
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
    const spotRow: number = low + tip;
    spots[k] = spotRow;
    spots[k + 1] = column;
    spots[k + 2] = tip && (low < 0 || high >= rings) || lower === 2 ? 0 : 1;
    filledRows[spotRow] = 1;
    filledColumns[column] = 1;
  }
  const rows: number[] = [];
  const rowOrder: Int32Array = new Int32Array(rawRows);
  for (let r: number = 0; r < rawRows; ++r)
    if (filledRows[r]) {
      rowOrder[r] = rows.length;
      rows.push(r);
    }
  const columns: number[] = [];
  const columnOrder: Int32Array = new Int32Array(wide);
  for (let c: number = 0; c < wide; ++c)
    if (filledColumns[c]) {
      columnOrder[c] = columns.length;
      columns.push(c);
    }
  const faces: Int32Array = new Int32Array(2 * rows.length * columns.length).fill(-1);
  for (let k: number = 0; k < triangles.length; k += 3)
    faces[2 * (rowOrder[spots[k]!]! * columns.length + columnOrder[spots[k + 1]!]!) + spots[k + 2]!] = k / 3;
  const stations: Float64Array = new Float64Array(rows.length + 1);
  for (let i: number = 0; i < rows.length; ++i) {
    const r: number = rows[i]!;
    stations[i] = tip && r === 0
      ? charts[0]!
      : charts[2 * (tip + (r - tip) * wide)]!;
  }
  const lastRow: number = rows[rows.length - 1]!;
  stations[rows.length] = tip
    ? lastRow === rings ? charts[2 * (count - 1)]! : charts[2 * (tip + (lastRow - tip + 1) * wide)]!
    : lastRow === rings - 1 ? period : charts[2 * ((lastRow + 1) * wide)]!;
  return {
    solid,
    stations,
    rows: Int32Array.from(rows),
    wide,
    faces,
    turns: Float64Array.from([
      ...columns.map((c) => charts[2 * (tip + c) + 1]!),
      1,
    ]),
    columns: Int32Array.from(columns),
  };
}
