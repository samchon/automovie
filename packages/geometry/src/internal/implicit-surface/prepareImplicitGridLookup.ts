/**
 * Trilinear value and gradient lookup on a closed box (PBRT v3,
 * GridDensityMedium::Density). Evaluate each lattice node only when its
 * first incident cell is needed. Adjacent cells share their common face.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the test of a point
 * against an oriented box
 * @param counts Nodes along each axis, two at least.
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
  const grid: Float32Array = new Float32Array(4 * nx * ny * nz);
  // Whether a node has its value, and whether all eight nodes of the cell above it have.
  const ready: Uint8Array = new Uint8Array(nx * ny * nz);
  const closed: Uint8Array = new Uint8Array(nx * ny * nz);
  const normal: Float64Array = new Float64Array(3);
  function fill(i: number, j: number, k: number, offset: number): void {
    if (ready[offset / 4]) return;
    grid[offset] = sample(x0 + i / sx, y0 + j / sy, z0 + k / sz, normal);
    grid[offset + 1] = normal[0]!;
    grid[offset + 2] = normal[1]!;
    grid[offset + 3] = normal[2]!;
    ready[offset / 4] = 1;
  }

  const rowStride: number = 4 * nx;
  const planeStride: number = 4 * nx * ny;
  return (x: number, y: number, z: number, gradient?: Float64Array): number => {
    // Project onto the carrier axes before testing the box, as in
    // three.js OBB.containsPoint. The caller already needs those local
    // coordinates to look up the field.
    // https://github.com/mrdoob/three.js/blob/ff444bfabf7656fd279d354d2d3905ac52fc2449/examples/jsm/math/OBB.js#L178-L189
    if (x < x0 || y < y0 || z < z0 || x > x1 || y > y1 || z > z1) {
      if (gradient !== undefined) {
        gradient[0] = 0;
        gradient[1] = 0;
        gradient[2] = 0;
      }
      return 0;
    }
    const u: number = (x - x0) * sx;
    const v: number = (y - y0) * sy;
    const w: number = (z - z0) * sz;
    const i: number = Math.min(Math.floor(u), nx - 2);
    const j: number = Math.min(Math.floor(v), ny - 2);
    const k: number = Math.min(Math.floor(w), nz - 2);
    const dx: number = u - i;
    const dy: number = v - j;
    const dz: number = w - k;
    const ox: number = 1 - dx;
    const oy: number = 1 - dy;
    const oz: number = 1 - dz;
    const cell: number = i + nx * (j + ny * k);
    const o0: number = 4 * cell;
    const o1: number = o0 + 4;
    const o2: number = o0 + rowStride;
    const o3: number = o2 + 4;
    const o4: number = o0 + planeStride;
    const o5: number = o4 + 4;
    const o6: number = o4 + rowStride;
    const o7: number = o6 + 4;
    if (!closed[cell]) {
      fill(i, j, k, o0);
      fill(i + 1, j, k, o1);
      fill(i, j + 1, k, o2);
      fill(i + 1, j + 1, k, o3);
      fill(i, j, k + 1, o4);
      fill(i + 1, j, k + 1, o5);
      fill(i, j + 1, k + 1, o6);
      fill(i + 1, j + 1, k + 1, o7);
      closed[cell] = 1;
    }
    const w0: number = ox * oy * oz;
    const w1: number = dx * oy * oz;
    const w2: number = ox * dy * oz;
    const w3: number = dx * dy * oz;
    const w4: number = ox * oy * dz;
    const w5: number = dx * oy * dz;
    const w6: number = ox * dy * dz;
    const w7: number = dx * dy * dz;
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
  };
}
