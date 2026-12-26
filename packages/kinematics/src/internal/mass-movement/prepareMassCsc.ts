import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

import type { IMassCscPlan } from "./IMassCscPlan";

/**
 * Prepare a reusable compressed-sparse-column scatter plan for a declared entry topology.
 *
 * Groups entries by column without allocating intermediate maps or global sort tuples, keeps
 * every explicitly declared zero slot in the sparsity pattern, and maps duplicate `(row, column)`
 * occurrences to the same CSC slot so `fill` accumulates values in exact declared order.
 */
export function prepareMassCsc(
  rows: number,
  columns: number,
  entryRows: Int32Array,
  entryCols: Int32Array,
  entryVals: Float64Array,
  entryCount: number,
): IMassCscPlan {
  const savedRows: Int32Array = entryRows.slice(0, entryCount);
  const savedCols: Int32Array = entryCols.slice(0, entryCount);
  const colCounts: Int32Array = new Int32Array(columns);
  for (let k: number = 0; k < entryCount; ++k)
    colCounts[savedCols[k]!] = colCounts[savedCols[k]!]! + 1;

  const colOffset: Int32Array = new Int32Array(columns + 1);
  for (let col: number = 0; col < columns; ++col)
    colOffset[col + 1] = colOffset[col]! + colCounts[col]!;

  const cursor: Int32Array = colOffset.slice(0, columns);
  const bucketed: Int32Array = new Int32Array(entryCount);
  for (let k: number = 0; k < entryCount; ++k) {
    const col: number = savedCols[k]!;
    const pos: number = cursor[col]!;
    bucketed[pos] = k;
    cursor[col] = pos + 1;
  }

  const start: number[] = new Array<number>(columns + 1).fill(0);
  const index: number[] = [];
  const slots: Int32Array = new Int32Array(entryCount);
  const rowSlot: Int32Array = new Int32Array(rows).fill(-1);
  const colUniqueRows: number[] = [];

  for (let col: number = 0; col < columns; ++col) {
    const begin: number = colOffset[col]!;
    const end: number = colOffset[col + 1]!;
    colUniqueRows.length = 0;
    for (let p: number = begin; p < end; ++p) {
      const r: number = savedRows[bucketed[p]!]!;
      if (rowSlot[r] === -1) {
        rowSlot[r] = -2;
        colUniqueRows.push(r);
      }
    }
    if (colUniqueRows.length > 1)
      colUniqueRows.sort((a: number, b: number): number => a - b);
    const colStart: number = index.length;
    start[col] = colStart;
    for (let u: number = 0; u < colUniqueRows.length; ++u) {
      const r: number = colUniqueRows[u]!;
      const slot: number = colStart + u;
      rowSlot[r] = slot;
      index.push(r);
    }
    for (let p: number = begin; p < end; ++p) {
      const k: number = bucketed[p]!;
      slots[k] = rowSlot[savedRows[k]!]!;
    }
    for (let u: number = 0; u < colUniqueRows.length; ++u)
      rowSlot[colUniqueRows[u]!] = -1;
  }
  start[columns] = index.length;

  const value: number[] = new Array<number>(index.length).fill(0);
  const fill = (nextVals: Float64Array, nextCount: number): void => {
    value.fill(0);
    for (let k: number = 0; k < nextCount; ++k) {
      const slot: number = slots[k]!;
      value[slot] = value[slot]! + nextVals[k]!;
    }
  };
  fill(entryVals, entryCount);

  const matrix: AutoMovieGeometrySparseQuadratic.IMatrix = {
    rows,
    columns,
    start,
    index,
    value,
  };
  const matches = (
    nextRows: number,
    nextCols: number,
    nextEntryRows: Int32Array,
    nextEntryCols: Int32Array,
    nextCount: number,
  ): boolean => {
    if (
      nextRows !== rows ||
      nextCols !== columns ||
      nextCount !== entryCount
    )
      return false;
    for (let k: number = 0; k < entryCount; ++k)
      if (
        nextEntryRows[k] !== savedRows[k] ||
        nextEntryCols[k] !== savedCols[k]
      )
        return false;
    return true;
  };
  return {
    rows,
    columns,
    entryRows: savedRows,
    entryCols: savedCols,
    slots,
    matrix,
    fill,
    matches,
  };
}
