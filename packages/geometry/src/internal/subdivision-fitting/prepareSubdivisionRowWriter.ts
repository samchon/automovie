import type { ISubdivisionRowWriter } from "./ISubdivisionRowWriter";

/**
 * Begin a sparse table with a stated number of rows.
 *
 * A row is gathered in one weight for each column, with a mark that tells which of
 * them it has touched, so its cost is that of the entries that it adds (Gustavson).
 * Its entries keep the order in which their columns were first touched, and a weight
 * of 0 is left out.
 *
 * @param capacity Entries to make room for at first.
 */
export function prepareSubdivisionRowWriter(
  rowCount: number,
  columnCount: number,
  capacity: number,
): ISubdivisionRowWriter {
  const gathered: Float64Array = new Float64Array(columnCount);
  const marks: Int32Array = new Int32Array(columnCount);
  const touched: Int32Array = new Int32Array(columnCount);
  let active: number = 0;
  let room: number = Math.max(32, capacity);
  let indices: Int32Array = new Int32Array(room);
  let weights: Float64Array = new Float64Array(room);
  const offsets: Int32Array = new Int32Array(rowCount + 1);
  let row: number = 0;
  let written: number = 0;
  return {
    add: (table, from, scale) => {
      if (scale === 0) return;
      const end: number = table.offsets[from + 1]!;
      for (let k: number = table.offsets[from]!; k < end; ++k) {
        const column: number = table.indices[k]!;
        const weight: number = table.weights[k]! * scale;
        if (marks[column] === row + 1) gathered[column] = gathered[column]! + weight;
        else {
          marks[column] = row + 1;
          gathered[column] = weight;
          touched[active++] = column;
        }
      }
    },
    end: () => {
      if (written + active > room) {
        while (written + active > room) room *= 2;
        const wider: Int32Array = new Int32Array(room);
        const heavier: Float64Array = new Float64Array(room);
        wider.set(indices);
        heavier.set(weights);
        indices = wider;
        weights = heavier;
      }
      for (let k: number = 0; k < active; ++k) {
        const column: number = touched[k]!;
        if (gathered[column] === 0) continue;
        indices[written] = column;
        weights[written++] = gathered[column]!;
      }
      offsets[++row] = written;
      active = 0;
    },
    rows: () => ({
      rowCount,
      columnCount,
      offsets,
      indices: indices.slice(0, written),
      weights: weights.slice(0, written),
    }),
  };
}
