/**
 * Give every packed XYZ point the number of the first point within `distance`
 * of it along each axis, counting such first points from zero in their order.
 *
 * The first points are kept in an open-addressing table by grid cell. A cell is
 * 1,024 distances wide, so a point looks into a neighbouring cell only when it
 * lies next to that cell's border, and no pair is lost there. Distance zero
 * joins equal coordinates alone, and both signs of zero are equal.
 *
 * V points take O(V) expected time and memory.
 */
export function weldPoints(
  positions: ArrayLike<number>,
  distance: number,
): Int32Array {
  const count: number = positions.length / 3;
  // IDs run from zero to count - 1. A negative ID marks an empty slot.
  if (count > 0x80000000)
    throw new RangeError("Mesh vertex identities exceed signed 32-bit storage.");
  const welded: Int32Array = new Int32Array(count);
  let size: number = 32;
  while (size < 2 * count) size *= 2;
  const mask: number = size - 1;
  const slots: Int32Array = new Int32Array(size).fill(-1);
  const kept: Float64Array = new Float64Array(3 * count);
  const cell: number = 1024 * distance;
  const real: Float64Array = new Float64Array(1);
  const bits: Int32Array = new Int32Array(real.buffer);
  let known: number = 0;

  function mix(hash: number, value: number): number {
    real[0] = value;
    return Math.imul(hash ^ bits[0]!, 0x9e3779b1) ^
      Math.imul(bits[1]!, 0x85ebca6b);
  }
  function start(x: number, y: number, z: number): number {
    const hash: number = Math.imul(mix(mix(mix(0, x), y), z), 0xc2b2ae35);
    return ((hash ^ (hash >>> 16)) & mask) >>> 0;
  }
  /** The other cell a coordinate reaches, or its own. */
  function beside(at: number, own: number): number {
    const across: number = at - own;
    return across > 0.498 ? own + 1 : across < -0.498 ? own - 1 : own;
  }

  for (let point: number = 0; point < count; ++point) {
    const x: number = positions[3 * point]! + 0;
    const y: number = positions[3 * point + 1]! + 0;
    const z: number = positions[3 * point + 2]! + 0;
    const ax: number = cell > 0 ? x / cell : x;
    const ay: number = cell > 0 ? y / cell : y;
    const az: number = cell > 0 ? z / cell : z;
    const cx: number = cell > 0 ? Math.round(ax) + 0 : x;
    const cy: number = cell > 0 ? Math.round(ay) + 0 : y;
    const cz: number = cell > 0 ? Math.round(az) + 0 : z;
    const nx: number = cell > 0 ? beside(ax, cx) + 0 : cx;
    const ny: number = cell > 0 ? beside(ay, cy) + 0 : cy;
    const nz: number = cell > 0 ? beside(az, cz) + 0 : cz;
    let found: number = -1;
    let free: number = -1;
    for (let side: number = 0; side < 8; ++side) {
      if (
        (side & 1 &&
        nx === cx) ||
        (side & 2 &&
        ny === cy) ||
        (side & 4 &&
        nz === cz)
      )
        continue;
      let slot: number = start(
        side & 1 ? nx : cx,
        side & 2 ? ny : cy,
        side & 4 ? nz : cz,
      );
      for (let id: number = slots[slot]!; id !== -1; id = slots[slot]!) {
        if (
          (found === -1 || id < found) &&
          Math.abs(kept[3 * id]! - x) <= distance &&
          Math.abs(kept[3 * id + 1]! - y) <= distance &&
          Math.abs(kept[3 * id + 2]! - z) <= distance
        ) {
          found = id;
          if (found === 0) break;
        }
        slot = ((slot + 1) & mask) >>> 0;
      }
      // No earlier representative can displace identity zero.
      if (found === 0) break;
      if (side === 0) free = slot;
    }
    if (found === -1) {
      found = known++;
      slots[free] = found;
      kept[3 * found] = x;
      kept[3 * found + 1] = y;
      kept[3 * found + 2] = z;
    }
    welded[point] = found;
  }
  return welded;
}
