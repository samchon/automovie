import { IS_LITTLE_ENDIAN } from "../array-archive/IS_LITTLE_ENDIAN";
import { MESH_LEAF_SIZE } from "./MESH_LEAF_SIZE";

/** Partition a nonempty set in stable median order and emit children before their parent. */
export function partitionMeshQueryHierarchy<Node>(
  n: number,
  load: (write: (
    index: number, lx: number, ly: number, lz: number, hx: number, hy: number, hz: number,
    cx: number, cy: number, cz: number,
  ) => void) => void,
  leaf: (
    order: Int32Array, from: number, to: number, bounds: IColumns,
    lx: number, ly: number, lz: number, hx: number, hy: number, hz: number,
  ) => Node,
  branch: (
    left: Node, right: Node,
    lx: number, ly: number, lz: number, hx: number, hy: number, hz: number,
  ) => Node,
): Node {
  // Unpack all entry bounds and centres once into one contiguous Float64Array
  // slab (eliminating per-level object derefs and entries.slice allocations).
  const slab: Float64Array = new Float64Array(9 * n);
  const lowX: Float64Array = slab.subarray(0, n);
  const lowY: Float64Array = slab.subarray(n, 2 * n);
  const lowZ: Float64Array = slab.subarray(2 * n, 3 * n);
  const highX: Float64Array = slab.subarray(3 * n, 4 * n);
  const highY: Float64Array = slab.subarray(4 * n, 5 * n);
  const highZ: Float64Array = slab.subarray(5 * n, 6 * n);
  const centreX: Float64Array = slab.subarray(6 * n, 7 * n);
  const centreY: Float64Array = slab.subarray(7 * n, 8 * n);
  const centreZ: Float64Array = slab.subarray(8 * n, 9 * n);

  let rootMinX: number = Infinity;
  let rootMinY: number = Infinity;
  let rootMinZ: number = Infinity;
  let rootMaxX: number = -Infinity;
  let rootMaxY: number = -Infinity;
  let rootMaxZ: number = -Infinity;
  load((i, lx, ly, lz, hx, hy, hz, cx, cy, cz) => {
    lowX[i] = lx;
    lowY[i] = ly;
    lowZ[i] = lz;
    highX[i] = hx;
    highY[i] = hy;
    highZ[i] = hz;
    // Canonicalize -0 to +0 so bitwise radix order matches a - b === 0 stability.
    centreX[i] = cx === 0 ? 0 : cx;
    centreY[i] = cy === 0 ? 0 : cy;
    centreZ[i] = cz === 0 ? 0 : cz;
    if (lx < rootMinX) rootMinX = lx;
    if (ly < rootMinY) rootMinY = ly;
    if (lz < rootMinZ) rootMinZ = lz;
    if (hx > rootMaxX) rootMaxX = hx;
    if (hy > rootMaxY) rootMaxY = hy;
    if (hz > rootMaxZ) rootMaxZ = hz;
  });
  const bounds: IColumns = { lowX, lowY, lowZ, highX, highY, highZ };

  // Presort all three axis orders once in O(n) (radix) or O(n log n) (merge),
  // then stably partition in O(n) per tree level for O(n log n) total build.
  const order0: Int32Array = new Int32Array(n);
  const order1: Int32Array = new Int32Array(n);
  const order2: Int32Array = new Int32Array(n);
  const scratch: Int32Array = new Int32Array(n);
  if (n > RADIX_THRESHOLD) {
    const keysLo: Uint32Array = new Uint32Array(n);
    const keysHi: Uint32Array = new Uint32Array(n);
    const counts: Int32Array = new Int32Array(256);
    sortAxisRadix(centreX, n, order0, scratch, keysLo, keysHi, counts);
    sortAxisRadix(centreY, n, order1, scratch, keysLo, keysHi, counts);
    sortAxisRadix(centreZ, n, order2, scratch, keysLo, keysHi, counts);
  } else {
    sortAxisMerge(centreX, n, order0, scratch);
    sortAxisMerge(centreY, n, order1, scratch);
    sortAxisMerge(centreZ, n, order2, scratch);
  }
  const orders: readonly [Int32Array, Int32Array, Int32Array] = [
    order0,
    order1,
    order2,
  ];
  const side: Uint8Array = new Uint8Array(n);

  function build(
    from: number,
    to: number,
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    parentAxis: number,
  ): Node {
    const len: number = to - from;
    if (len <= MESH_LEAF_SIZE) {
      return leaf(orders[parentAxis]!, from, to, bounds, minX, minY, minZ, maxX, maxY, maxZ);
    }

    let axis: number = 0;
    let bestSpan: number = maxX - minX;
    const spanY: number = maxY - minY;
    if (spanY > bestSpan) {
      axis = 1;
      bestSpan = spanY;
    }
    const spanZ: number = maxZ - minZ;
    if (spanZ > bestSpan) axis = 2;

    const middle: number = from + (len >> 1);
    const primary: Int32Array = orders[axis]!;
    const needOtherPartition: boolean =
      middle - from > MESH_LEAF_SIZE || to - middle > MESH_LEAF_SIZE;

    let lMinX: number = Infinity;
    let lMinY: number = Infinity;
    let lMinZ: number = Infinity;
    let lMaxX: number = -Infinity;
    let lMaxY: number = -Infinity;
    let lMaxZ: number = -Infinity;
    for (let i: number = from; i < middle; ++i) {
      const idx: number = primary[i]!;
      if (needOtherPartition) side[idx] = 0;
      const lx: number = lowX[idx]!;
      const ly: number = lowY[idx]!;
      const lz: number = lowZ[idx]!;
      const hx: number = highX[idx]!;
      const hy: number = highY[idx]!;
      const hz: number = highZ[idx]!;
      if (lx < lMinX) lMinX = lx;
      if (ly < lMinY) lMinY = ly;
      if (lz < lMinZ) lMinZ = lz;
      if (hx > lMaxX) lMaxX = hx;
      if (hy > lMaxY) lMaxY = hy;
      if (hz > lMaxZ) lMaxZ = hz;
    }

    let rMinX: number = Infinity;
    let rMinY: number = Infinity;
    let rMinZ: number = Infinity;
    let rMaxX: number = -Infinity;
    let rMaxY: number = -Infinity;
    let rMaxZ: number = -Infinity;
    for (let i: number = middle; i < to; ++i) {
      const idx: number = primary[i]!;
      if (needOtherPartition) side[idx] = 1;
      const lx: number = lowX[idx]!;
      const ly: number = lowY[idx]!;
      const lz: number = lowZ[idx]!;
      const hx: number = highX[idx]!;
      const hy: number = highY[idx]!;
      const hz: number = highZ[idx]!;
      if (lx < rMinX) rMinX = lx;
      if (ly < rMinY) rMinY = ly;
      if (lz < rMinZ) rMinZ = lz;
      if (hx > rMaxX) rMaxX = hx;
      if (hy > rMaxY) rMaxY = hy;
      if (hz > rMaxZ) rMaxZ = hz;
    }

    if (needOtherPartition) {
      const otherA: Int32Array = axis === 0 ? order1 : order0;
      const otherB: Int32Array = axis === 2 ? order1 : order2;
      let lCur: number = from;
      let rCur: number = middle;
      for (let i: number = from; i < to; ++i) {
        const idx: number = otherA[i]!;
        if (side[idx] === 0) scratch[lCur++] = idx;
        else scratch[rCur++] = idx;
      }
      otherA.set(scratch.subarray(from, to), from);

      lCur = from;
      rCur = middle;
      for (let i: number = from; i < to; ++i) {
        const idx: number = otherB[i]!;
        if (side[idx] === 0) scratch[lCur++] = idx;
        else scratch[rCur++] = idx;
      }
      otherB.set(scratch.subarray(from, to), from);
    }

    return branch(
      build(from, middle, lMinX, lMinY, lMinZ, lMaxX, lMaxY, lMaxZ, axis),
      build(middle, to, rMinX, rMinY, rMinZ, rMaxX, rMaxY, rMaxZ, axis),
      minX, minY, minZ, maxX, maxY, maxZ,
    );
  }

  return build(
    0,
    n,
    rootMinX,
    rootMinY,
    rootMinZ,
    rootMaxX,
    rootMaxY,
    rootMaxZ,
    0,
  );
}

interface IColumns {
  readonly lowX: Float64Array;
  readonly lowY: Float64Array;
  readonly lowZ: Float64Array;
  readonly highX: Float64Array;
  readonly highY: Float64Array;
  readonly highZ: Float64Array;
}

const RADIX_THRESHOLD: number = 256;

function sortAxisMerge(
  centres: Float64Array,
  n: number,
  out: Int32Array,
  tmp: Int32Array,
): void {
  for (let i: number = 0; i < n; ++i) out[i] = i;
  let src: Int32Array = out;
  let dst: Int32Array = tmp;
  for (let width: number = 1; width < n; width <<= 1) {
    for (let left: number = 0; left < n; left += width << 1) {
      const mid: number = left + width < n ? left + width : n;
      const right: number =
        left + (width << 1) < n ? left + (width << 1) : n;
      let i: number = left;
      let j: number = mid;
      let k: number = left;
      while (i < mid && j < right) {
        const a: number = src[i]!;
        const b: number = src[j]!;
        if (centres[a]! <= centres[b]!) {
          dst[k++] = a;
          ++i;
        } else {
          dst[k++] = b;
          ++j;
        }
      }
      while (i < mid) dst[k++] = src[i++]!;
      while (j < right) dst[k++] = src[j++]!;
    }
    const swap: Int32Array = src;
    src = dst;
    dst = swap;
  }
  if (src !== out) out.set(src);
}

function sortAxisRadix(
  centres: Float64Array,
  n: number,
  out: Int32Array,
  tmp: Int32Array,
  keysLo: Uint32Array,
  keysHi: Uint32Array,
  counts: Int32Array,
): void {
  const raw: Uint32Array = new Uint32Array(
    centres.buffer,
    centres.byteOffset,
    2 * n,
  );
  for (let i: number = 0; i < n; ++i) {
    const u0: number = raw[2 * i]!;
    const u1: number = raw[2 * i + 1]!;
    const lo: number = IS_LITTLE_ENDIAN ? u0 : u1;
    const hi: number = IS_LITTLE_ENDIAN ? u1 : u0;
    if ((hi & 0x80000000) !== 0) {
      keysHi[i] = ~hi >>> 0;
      keysLo[i] = ~lo >>> 0;
    } else {
      keysHi[i] = (hi ^ 0x80000000) >>> 0;
      keysLo[i] = lo;
    }
    out[i] = i;
  }

  let src: Int32Array = out;
  let dst: Int32Array = tmp;
  for (let pass: number = 0; pass < 8; ++pass) {
    const keys: Uint32Array = pass < 4 ? keysLo : keysHi;
    const shift: number = (pass & 3) << 3;
    counts.fill(0);
    for (let i: number = 0; i < n; ++i) {
      const b: number = (keys[src[i]!]! >>> shift) & 0xff;
      counts[b] = counts[b]! + 1;
    }
    const firstB: number = (keys[src[0]!]! >>> shift) & 0xff;
    if (counts[firstB] === n) continue;
    let sum: number = 0;
    for (let b: number = 0; b < 256; ++b) {
      const c: number = counts[b]!;
      counts[b] = sum;
      sum += c;
    }
    for (let i: number = 0; i < n; ++i) {
      const idx: number = src[i]!;
      const b: number = (keys[idx]! >>> shift) & 0xff;
      const pos: number = counts[b]!;
      dst[pos] = idx;
      counts[b] = pos + 1;
    }
    const swap: Int32Array = src;
    src = dst;
    dst = swap;
  }
  if (src !== out) out.set(src);
}
