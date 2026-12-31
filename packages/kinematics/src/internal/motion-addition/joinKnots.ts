import { NEAREST } from "./NEAREST";

/**
 * All knots of several curves in rising order.
 *
 * Knots that differ by rounding alone become one. A stated second is kept to the last bit, and
 * two stated ones are never joined.
 */
export function joinKnots(
  rows: readonly Float64Array[],
  stated: Iterable<number>,
): Float64Array {
  let total: number = 0;
  for (let i: number = 0; i < rows.length; ++i) total += rows[i]!.length;
  // A lone knot cannot be joined. Still consume a caller's custom iterator.
  if (total < 2 && (
    (Array.isArray(stated) && stated[Symbol.iterator] === Array.prototype[Symbol.iterator]) ||
    (stated instanceof Float64Array && stated[Symbol.iterator] === Float64Array.prototype[Symbol.iterator])
  )) {
    if (total === 0) return new Float64Array(0);
    return Float64Array.of(rows.find((row) => row.length === 1)![0]!);
  }
  const fixed: ReadonlySet<number> = new Set(stated);
  if (total === 0) return new Float64Array(0);
  const out: Float64Array = new Float64Array(total);
  let count: number = 0;

  if (rows.length === 1) {
    const row: Float64Array = rows[0]!;
    for (let i: number = 0; i < row.length; ++i) push(row[i]!);
  } else if (rows.length === 2) {
    const a: Float64Array = rows[0]!;
    const b: Float64Array = rows[1]!;
    let ia: number = 0;
    let ib: number = 0;
    while (ia < a.length && ib < b.length) {
      const va: number = a[ia]!;
      const vb: number = b[ib]!;
      if (va <= vb) {
        push(va);
        ++ia;
      } else {
        push(vb);
        ++ib;
      }
    }
    while (ia < a.length) push(a[ia++]!);
    while (ib < b.length) push(b[ib++]!);
  } else {
    const k: number = rows.length;
    const pos: Int32Array = new Int32Array(k);
    const heapRow: Int32Array = new Int32Array(k);
    const heapVal: Float64Array = new Float64Array(k);
    let size: number = 0;
    for (let i: number = 0; i < k; ++i) {
      const row: Float64Array = rows[i]!;
      if (row.length === 0) continue;
      let at: number = size++;
      const val: number = row[0]!;
      while (at > 0) {
        const parent: number = (at - 1) >>> 1;
        if (heapVal[parent]! <= val) break;
        heapVal[at] = heapVal[parent]!;
        heapRow[at] = heapRow[parent]!;
        at = parent;
      }
      heapVal[at] = val;
      heapRow[at] = i;
    }
    while (size > 0) {
      push(heapVal[0]!);
      const r: number = heapRow[0]!;
      const nextPos: number = pos[r]! + 1;
      const row: Float64Array = rows[r]!;
      if (nextPos < row.length) {
        pos[r] = nextPos;
        siftDown(0, row[nextPos]!, r, size, heapVal, heapRow);
      } else {
        --size;
        if (size > 0)
          siftDown(0, heapVal[size]!, heapRow[size]!, size, heapVal, heapRow);
      }
    }
  }
  return count === out.length ? out : out.slice(0, count);

  function push(second: number): void {
    if (count === 0) {
      out[count++] = second;
      return;
    }
    const last: number = out[count - 1]!;
    if (
      second - last > NEAREST ||
      (second !== last && fixed.has(second) && fixed.has(last))
    )
      out[count++] = second;
    else if (fixed.has(second)) out[count - 1] = second;
  }
}

function siftDown(
  start: number,
  val: number,
  row: number,
  size: number,
  heapVal: Float64Array,
  heapRow: Int32Array,
): void {
  let at: number = start;
  const half: number = size >>> 1;
  while (at < half) {
    let child: number = (at << 1) + 1;
    const right: number = child + 1;
    if (right < size && heapVal[right]! < heapVal[child]!) child = right;
    if (val <= heapVal[child]!) break;
    heapVal[at] = heapVal[child]!;
    heapRow[at] = heapRow[child]!;
    at = child;
  }
  heapVal[at] = val;
  heapRow[at] = row;
}
