/**
 * Largest power-of-two slot capacity representable without signed 32-bit wrap
 * (`2^30 = 1,073,741,824`).
 */
const MAX_TABLE_CAPACITY: number = 0x40000000;

/**
 * Open-addressed exact binary64 3D vertex interning table for mesh winding
 * topology checks.
 *
 * Validates power-of-two capacity before any typed-array allocation (preventing
 * signed `<<= 1` wrap past `2^30`) and avalanches high IEEE-754 exponent/mantissa
 * bits into low bits so dyadic grids such as `x = 1 + k / 256` distribute across
 * slots without quadratic probe chains.
 */
export function createWindingVertexTable(
  initialEntries: number,
  initialStorage: number = 16,
): createWindingVertexTable.ITable {
  let cap: number = checkedPowerOfTwo(initialEntries);
  let mask: number = cap - 1;
  let slots: Int32Array = new Int32Array(cap).fill(-1);
  let storageCap: number = checkedStorage(initialStorage);
  let vertX: Float64Array = new Float64Array(storageCap);
  let vertY: Float64Array = new Float64Array(storageCap);
  let vertZ: Float64Array = new Float64Array(storageCap);
  let count: number = 0;
  let probes: number = 0;

  const f64View: Float64Array = new Float64Array(1);
  const u32View: Uint32Array = new Uint32Array(f64View.buffer);

  function mix32(value: number): number {
    let h: number = value | 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h | 0;
  }

  function hashCoord(value: number): number {
    f64View[0] = value === 0 ? 0 : value;
    const lo: number = mix32(u32View[0]!);
    const hi: number = mix32(u32View[1]!);
    return mix32(Math.imul(lo, 0x9e3779b1) ^ hi);
  }

  function hashVertex(x: number, y: number, z: number): number {
    const h: number =
      Math.imul(hashCoord(x), 73856093) ^
      Math.imul(hashCoord(y), 19349663) ^
      Math.imul(hashCoord(z), 83492791);
    return mix32(h);
  }

  function growArrays(need: number): void {
    const next: number = checkedStorage(Math.max(need, storageCap * 2));
    const nx: Float64Array = new Float64Array(next);
    const ny: Float64Array = new Float64Array(next);
    const nz: Float64Array = new Float64Array(next);
    nx.set(vertX);
    ny.set(vertY);
    nz.set(vertZ);
    vertX = nx;
    vertY = ny;
    vertZ = nz;
    storageCap = next;
  }

  function rehash(): void {
    const nextCap: number = checkedPowerOfTwo(cap * 2);
    cap = nextCap;
    mask = cap - 1;
    slots = new Int32Array(cap).fill(-1);
    for (let id: number = 0; id < count; ++id) {
      let slot: number = hashVertex(vertX[id]!, vertY[id]!, vertZ[id]!) & mask;
      while (slots[slot] !== -1) {
        ++probes;
        slot = (slot + 1) & mask;
      }
      slots[slot] = id;
    }
  }

  function intern(rawX: number, rawY: number, rawZ: number): number {
    const x: number = rawX === 0 ? 0 : rawX;
    const y: number = rawY === 0 ? 0 : rawY;
    const z: number = rawZ === 0 ? 0 : rawZ;
    if (count * 2 >= cap) rehash();
    let slot: number = hashVertex(x, y, z) & mask;
    for (;;) {
      ++probes;
      const id: number = slots[slot]!;
      if (id === -1) {
        const nid: number = count++;
        if (nid >= storageCap) growArrays(nid + 1);
        vertX[nid] = x;
        vertY[nid] = y;
        vertZ[nid] = z;
        slots[slot] = nid;
        return nid;
      }
      if (vertX[id] === x && vertY[id] === y && vertZ[id] === z) return id;
      slot = (slot + 1) & mask;
    }
  }

  function copyPositions(out: Float64Array): void {
    for (let id: number = 0; id < count; ++id) {
      const o: number = 3 * id;
      out[o] = vertX[id]!;
      out[o + 1] = vertY[id]!;
      out[o + 2] = vertZ[id]!;
    }
  }

  return {
    intern,
    copyPositions,
    get count(): number {
      return count;
    },
    get probes(): number {
      return probes;
    },
  };
}

export namespace createWindingVertexTable {
  export interface ITable {
    intern(x: number, y: number, z: number): number;
    copyPositions(out: Float64Array): void;
    readonly count: number;
    readonly probes: number;
  }

  /**
   * Checked smallest power-of-two hash table capacity `>= Math.max(16, minEntries)`
   * without signed 32-bit shift wrap; throws `RangeError` before allocation when
   * `minEntries` exceeds `2^30`.
   */
  export function checkedCapacity(minEntries: number): number {
    return checkedPowerOfTwo(minEntries);
  }
}

function checkedPowerOfTwo(minEntries: number): number {
  if (
    !Number.isSafeInteger(minEntries) ||
    minEntries < 0 ||
    minEntries > MAX_TABLE_CAPACITY
  )
    throw new RangeError(
      `Mesh winding hash table capacity exceeds maximum representable power of two (${MAX_TABLE_CAPACITY}).`,
    );
  let cap: number = 16;
  while (cap < minEntries) {
    const next: number = cap * 2;
    if (next > MAX_TABLE_CAPACITY)
      throw new RangeError(
        `Mesh winding hash table capacity exceeds maximum representable power of two (${MAX_TABLE_CAPACITY}).`,
      );
    cap = next;
  }
  return cap;
}

function checkedStorage(minEntries: number): number {
  if (
    !Number.isSafeInteger(minEntries) ||
    minEntries < 0 ||
    minEntries > MAX_TABLE_CAPACITY
  )
    throw new RangeError(
      `Mesh winding table storage exceeds maximum representable capacity (${MAX_TABLE_CAPACITY}).`,
    );
  return Math.max(16, minEntries);
}
