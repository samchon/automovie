/** Number rest vertices by their coordinates rounded to micrometres. */
export function weldImplicitRegionVertices(
  pos: ArrayLike<number>,
  count: number,
): [vertices: Int32Array, size: number] {
  let pCap: number = 16;
  while (pCap < count * 2) pCap <<= 1;
  const pMask: number = pCap - 1;
  const pSlots: Int32Array = new Int32Array(pCap).fill(-1);
  const physQX: Int32Array = new Int32Array(count);
  const physQY: Int32Array = new Int32Array(count);
  const physQZ: Int32Array = new Int32Array(count);
  const table: Int32Array = new Int32Array(count);
  let next: number = 0;
  for (let v: number = 0; v < count; ++v) {
    const qx: number = Math.round(pos[3 * v]! * 1e6);
    const qy: number = Math.round(pos[3 * v + 1]! * 1e6);
    const qz: number = Math.round(pos[3 * v + 2]! * 1e6);
    let slot: number =
      (Math.imul(qx, 73856093) ^
        Math.imul(qy, 19349663) ^
        Math.imul(qz, 83492791)) &
      pMask;
    for (;;) {
      const cur: number = pSlots[slot]!;
      if (cur === -1) {
        physQX[next] = qx;
        physQY[next] = qy;
        physQZ[next] = qz;
        pSlots[slot] = next;
        table[v] = next++;
        break;
      }
      if (physQX[cur] === qx && physQY[cur] === qy && physQZ[cur] === qz) {
        table[v] = cur;
        break;
      }
      slot = (slot + 1) & pMask;
    }
  }
  return [table, next];
}
