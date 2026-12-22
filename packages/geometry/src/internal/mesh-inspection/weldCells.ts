/*
 * Welded corner id of every vertex: vertices whose three rounded lattice
 * indices agree share one id, numbered from zero in first-seen order.
 *
 * Uses a single call-local open-addressing hash table over IEEE binary64
 * bit representations of the rounded `(x, y, z)` lattice indices (`+ 0` folds
 * `-0` to `+0`) instead of multi-stage JS Maps.
 * Parameter positions: Flat xyz buffer.
 * Parameter vertexCount: Vertices in it, whose square is a safe integer.
 * Parameter weld: Lattice cells per unit of length, positive and finite.
 * Returns: One id per vertex.
 */
export function weldCells(
  positions: ArrayLike<number>,
  vertexCount: number,
  weld: number,
): Int32Array {
  const cellOf: Int32Array = new Int32Array(vertexCount);
  if (vertexCount === 0) return cellOf;

  let htSize: number = 32;
  while (htSize < vertexCount * 2) htSize *= 2;
  const htMask: number = htSize - 1;
  const htSlots: Int32Array = new Int32Array(htSize).fill(-1);
  const cellX: Float64Array = new Float64Array(vertexCount);
  const cellY: Float64Array = new Float64Array(vertexCount);
  const cellZ: Float64Array = new Float64Array(vertexCount);
  const f64View: Float64Array = new Float64Array(1);
  const i32View: Int32Array = new Int32Array(f64View.buffer);
  let cellCount: number = 0;

  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    const base: number = 3 * vertex;
    const lx: number = Math.round(positions[base]! * weld) + 0;
    const ly: number = Math.round(positions[base + 1]! * weld) + 0;
    const lz: number = Math.round(positions[base + 2]! * weld) + 0;
    // Scaling to the weld lattice can overflow a finite coordinate.
    if (
      Math.abs(lx) === Infinity ||
      Math.abs(ly) === Infinity ||
      Math.abs(lz) === Infinity
    )
      throw new Error(
        `measureAutoMovieMeshDefects: vertex ${vertex} has no lattice cell`,
      );
    f64View[0] = lx;
    let h: number = Math.imul(i32View[0]!, 0x9e3779b1) ^ i32View[1]!;
    f64View[0] = ly;
    h = Math.imul(h ^ i32View[0]!, 0x85ebca6b) ^ i32View[1]!;
    f64View[0] = lz;
    h = Math.imul(h ^ i32View[0]!, 0xc2b2ae35) ^ i32View[1]!;
    h ^= h >>> 16;

    let slot: number = h & htMask;
    while (true) {
      const existing: number = htSlots[slot]!;
      if (existing === -1) {
        const id: number = cellCount++;
        cellX[id] = lx;
        cellY[id] = ly;
        cellZ[id] = lz;
        htSlots[slot] = id;
        cellOf[vertex] = id;
        break;
      }
      if (
        cellX[existing] === lx &&
        cellY[existing] === ly &&
        cellZ[existing] === lz
      ) {
        cellOf[vertex] = existing;
        break;
      }
      slot = (slot + 1) & htMask;
    }
  }
  return cellOf;
}
