interface IImplicitGridBrick {
  readonly values: Float32Array;
  readonly ready: Uint32Array;
}

const BRICK_SHIFT: number = 3;
const BRICK_SIZE: number = 1 << BRICK_SHIFT;
const BRICK_MASK: number = BRICK_SIZE - 1;
const BRICK_NODES: number = BRICK_SIZE * BRICK_SIZE * BRICK_SIZE;

/** The most nodes of an axis whose number still rounds up to a whole brick in 32 bits. */
const MOST_NODES: number = 0x7ffffff8;

/**
 * Sparse hashed `8^3`-brick trilinear value and gradient lookup on a closed box
 * (Museth 2013; PBRT v3 `GridDensityMedium`). Allocates `8x8x8` node bricks and
 * evaluates each lattice node only when its first incident cell is needed,
 * reproducing the dense lattice trilinear value and gradient identically while
 * avoiding dense 3D allocation for untouched regions.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): point-in-box guard
 * @param counts Nodes along each axis, whole numbers of two at least.
 */
export function prepareImplicitGridLookup(
  box: ArrayLike<number>,
  [nx, ny, nz]: readonly [number, number, number],
  sample: (x: number, y: number, z: number, normal: Float64Array) => number,
): (x: number, y: number, z: number, gradient?: Float64Array) => number {
  const x0: number = box[0]!;
  const y0: number = box[1]!;
  const z0: number = box[2]!;
  const x1: number = box[3]!;
  const y1: number = box[4]!;
  const z1: number = box[5]!;
  const sx: number = (nx - 1) / (x1 - x0);
  const sy: number = (ny - 1) / (y1 - y0);
  const sz: number = (nz - 1) / (z1 - z0);
  const bnx: number = (nx + BRICK_MASK) >> BRICK_SHIFT;
  const bny: number = (ny + BRICK_MASK) >> BRICK_SHIFT;
  // A signed shift must address every node, the packed brick key must remain an
  // injective integer, and no axis may overflow its step. A finer request reads
  // the original field.
  const packed: boolean =
    Math.min(nx, ny, nz) >= 2 &&
    Math.max(nx, ny, nz) <= MOST_NODES &&
    bnx * bny * Math.ceil(nz / BRICK_SIZE) <= Number.MAX_SAFE_INTEGER &&
    Math.min(sx, sy, sz) > 0 &&
    Math.max(sx, sy, sz) < Infinity;
  const bricks: Map<number, IImplicitGridBrick> = new Map();
  const normal: Float64Array = new Float64Array(3);

  function brickAt(bi: number, bj: number, bk: number): IImplicitGridBrick {
    const key: number = bi + bnx * (bj + bny * bk);
    let brick: IImplicitGridBrick | undefined = bricks.get(key);
    if (brick === undefined) {
      brick = {
        values: new Float32Array(4 * BRICK_NODES),
        ready: new Uint32Array(BRICK_NODES >> 5),
      };
      bricks.set(key, brick);
    }
    return brick;
  }

  function ensureLocal(
    brick: IImplicitGridBrick,
    local: number,
    i: number,
    j: number,
    k: number,
  ): number {
    const word: number = local >> 5;
    const bit: number = 1 << (local & 31);
    const offset: number = local << 2;
    if ((brick.ready[word]! & bit) === 0) {
      brick.values[offset] =
        sample(i === nx - 1 ? x1 : x0 + i / sx,
          j === ny - 1 ? y1 : y0 + j / sy,
          k === nz - 1 ? z1 : z0 + k / sz, normal);
      brick.values[offset + 1] = normal[0]!;
      brick.values[offset + 2] = normal[1]!;
      brick.values[offset + 3] = normal[2]!;
      brick.ready[word] = brick.ready[word]! | bit;
    }
    return offset;
  }

  function ensureCorner(
    i: number,
    j: number,
    k: number,
  ): { values: Float32Array; offset: number } {
    const brick: IImplicitGridBrick = brickAt(
      i >> BRICK_SHIFT,
      j >> BRICK_SHIFT,
      k >> BRICK_SHIFT,
    );
    const local: number =
      (i & BRICK_MASK) +
      ((j & BRICK_MASK) << BRICK_SHIFT) +
      ((k & BRICK_MASK) << (2 * BRICK_SHIFT));
    const offset: number = ensureLocal(brick, local, i, j, k);
    return { values: brick.values, offset };
  }

  return (x: number, y: number, z: number, gradient?: Float64Array): number => {
    if (x < x0 || y < y0 || z < z0 || x > x1 || y > y1 || z > z1) {
      if (gradient !== undefined) {
        gradient[0] = 0;
        gradient[1] = 0;
        gradient[2] = 0;
      }
      return 0;
    }
    if (!packed) return sample(x, y, z, gradient ?? normal);
    const u = x === x1 ? nx - 1 : Math.min(nx - 1, (x - x0) * sx);
    const v = y === y1 ? ny - 1 : Math.min(ny - 1, (y - y0) * sy);
    const w = z === z1 ? nz - 1 : Math.min(nz - 1, (z - z0) * sz);
    const i: number = Math.min(Math.floor(u), nx - 2);
    const j: number = Math.min(Math.floor(v), ny - 2);
    const k: number = Math.min(Math.floor(w), nz - 2);
    const dx: number = u - i;
    const dy: number = v - j;
    const dz: number = w - k;
    const ox: number = 1 - dx;
    const oy: number = 1 - dy;
    const oz: number = 1 - dz;
    const w0: number = ox * oy * oz;
    const w1: number = dx * oy * oz;
    const w2: number = ox * dy * oz;
    const w3: number = dx * dy * oz;
    const w4: number = ox * oy * dz;
    const w5: number = dx * oy * dz;
    const w6: number = ox * dy * dz;
    const w7: number = dx * dy * dz;

    const li: number = i & BRICK_MASK;
    const lj: number = j & BRICK_MASK;
    const lk: number = k & BRICK_MASK;
    if (li < BRICK_MASK && lj < BRICK_MASK && lk < BRICK_MASK) {
      const brick: IImplicitGridBrick = brickAt(
        i >> BRICK_SHIFT,
        j >> BRICK_SHIFT,
        k >> BRICK_SHIFT,
      );
      const base: number =
        li + (lj << BRICK_SHIFT) + (lk << (2 * BRICK_SHIFT));
      const o0: number = ensureLocal(brick, base, i, j, k);
      const o1: number = ensureLocal(brick, base + 1, i + 1, j, k);
      const o2: number = ensureLocal(brick, base + BRICK_SIZE, i, j + 1, k);
      const o3: number = ensureLocal(
        brick,
        base + BRICK_SIZE + 1,
        i + 1,
        j + 1,
        k,
      );
      const o4: number = ensureLocal(
        brick,
        base + BRICK_SIZE * BRICK_SIZE,
        i,
        j,
        k + 1,
      );
      const o5: number = ensureLocal(
        brick,
        base + BRICK_SIZE * BRICK_SIZE + 1,
        i + 1,
        j,
        k + 1,
      );
      const o6: number = ensureLocal(
        brick,
        base + BRICK_SIZE * BRICK_SIZE + BRICK_SIZE,
        i,
        j + 1,
        k + 1,
      );
      const o7: number = ensureLocal(
        brick,
        base + BRICK_SIZE * BRICK_SIZE + BRICK_SIZE + 1,
        i + 1,
        j + 1,
        k + 1,
      );
      const grid: Float32Array = brick.values;
      let value: number = 0;
      value += w0 * grid[o0]!;
      value += w1 * grid[o1]!;
      value += w2 * grid[o2]!;
      value += w3 * grid[o3]!;
      value += w4 * grid[o4]!;
      value += w5 * grid[o5]!;
      value += w6 * grid[o6]!;
      value += w7 * grid[o7]!;
      if (gradient !== undefined) {
        let g0: number = 0;
        let g1: number = 0;
        let g2: number = 0;
        g0 += w0 * grid[o0 + 1]!;
        g1 += w0 * grid[o0 + 2]!;
        g2 += w0 * grid[o0 + 3]!;
        g0 += w1 * grid[o1 + 1]!;
        g1 += w1 * grid[o1 + 2]!;
        g2 += w1 * grid[o1 + 3]!;
        g0 += w2 * grid[o2 + 1]!;
        g1 += w2 * grid[o2 + 2]!;
        g2 += w2 * grid[o2 + 3]!;
        g0 += w3 * grid[o3 + 1]!;
        g1 += w3 * grid[o3 + 2]!;
        g2 += w3 * grid[o3 + 3]!;
        g0 += w4 * grid[o4 + 1]!;
        g1 += w4 * grid[o4 + 2]!;
        g2 += w4 * grid[o4 + 3]!;
        g0 += w5 * grid[o5 + 1]!;
        g1 += w5 * grid[o5 + 2]!;
        g2 += w5 * grid[o5 + 3]!;
        g0 += w6 * grid[o6 + 1]!;
        g1 += w6 * grid[o6 + 2]!;
        g2 += w6 * grid[o6 + 3]!;
        g0 += w7 * grid[o7 + 1]!;
        g1 += w7 * grid[o7 + 2]!;
        g2 += w7 * grid[o7 + 3]!;
        gradient[0] = g0;
        gradient[1] = g1;
        gradient[2] = g2;
      }
      return value;
    }

    const c0 = ensureCorner(i, j, k);
    const c1 = ensureCorner(i + 1, j, k);
    const c2 = ensureCorner(i, j + 1, k);
    const c3 = ensureCorner(i + 1, j + 1, k);
    const c4 = ensureCorner(i, j, k + 1);
    const c5 = ensureCorner(i + 1, j, k + 1);
    const c6 = ensureCorner(i, j + 1, k + 1);
    const c7 = ensureCorner(i + 1, j + 1, k + 1);
    let value: number = 0;
    value += w0 * c0.values[c0.offset]!;
    value += w1 * c1.values[c1.offset]!;
    value += w2 * c2.values[c2.offset]!;
    value += w3 * c3.values[c3.offset]!;
    value += w4 * c4.values[c4.offset]!;
    value += w5 * c5.values[c5.offset]!;
    value += w6 * c6.values[c6.offset]!;
    value += w7 * c7.values[c7.offset]!;
    if (gradient !== undefined) {
      let g0: number = 0;
      let g1: number = 0;
      let g2: number = 0;
      g0 += w0 * c0.values[c0.offset + 1]!;
      g1 += w0 * c0.values[c0.offset + 2]!;
      g2 += w0 * c0.values[c0.offset + 3]!;
      g0 += w1 * c1.values[c1.offset + 1]!;
      g1 += w1 * c1.values[c1.offset + 2]!;
      g2 += w1 * c1.values[c1.offset + 3]!;
      g0 += w2 * c2.values[c2.offset + 1]!;
      g1 += w2 * c2.values[c2.offset + 2]!;
      g2 += w2 * c2.values[c2.offset + 3]!;
      g0 += w3 * c3.values[c3.offset + 1]!;
      g1 += w3 * c3.values[c3.offset + 2]!;
      g2 += w3 * c3.values[c3.offset + 3]!;
      g0 += w4 * c4.values[c4.offset + 1]!;
      g1 += w4 * c4.values[c4.offset + 2]!;
      g2 += w4 * c4.values[c4.offset + 3]!;
      g0 += w5 * c5.values[c5.offset + 1]!;
      g1 += w5 * c5.values[c5.offset + 2]!;
      g2 += w5 * c5.values[c5.offset + 3]!;
      g0 += w6 * c6.values[c6.offset + 1]!;
      g1 += w6 * c6.values[c6.offset + 2]!;
      g2 += w6 * c6.values[c6.offset + 3]!;
      g0 += w7 * c7.values[c7.offset + 1]!;
      g1 += w7 * c7.values[c7.offset + 2]!;
      g2 += w7 * c7.values[c7.offset + 3]!;
      gradient[0] = g0;
      gradient[1] = g1;
      gradient[2] = g2;
    }
    return value;
  };
}
