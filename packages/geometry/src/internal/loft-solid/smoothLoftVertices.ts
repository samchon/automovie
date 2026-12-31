/**
 * Compute one tangent- or crease-projected Laplacian smoothing displacement
 * pass over CSR vertex 1-rings, recording whether each vertex's neighbourhood
 * stays flatter than `turnCreased`.
 *
 * Neighbor displacements are summed before scaling once per axis (with an exact
 * binary64 reciprocal for power-of-two valences and a single division otherwise),
 * falling back to per-neighbor division whenever a partial sum overflows.
 */
export function smoothLoftVertices(input: {
  readonly count: number;
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number>;
  readonly nbrOffsets: ArrayLike<number>;
  readonly nbrRaw: ArrayLike<number>;
  readonly nbrLen: ArrayLike<number>;
  readonly creased: ArrayLike<boolean>;
  readonly turnCreased: number;
  readonly moves: Float64Array;
  readonly flat: Uint8Array;
}): void {
  const {
    count,
    positions,
    normals,
    nbrOffsets,
    nbrRaw,
    nbrLen,
    creased,
    turnCreased,
    moves,
    flat,
  } = input;
  for (let id: number = 0; id < count; ++id) {
    const start: number = nbrOffsets[id]!;
    const ringSize: number = nbrLen[id]!;
    const o: number = 3 * id;
    const px: number = positions[o]!;
    const py: number = positions[o + 1]!;
    const pz: number = positions[o + 2]!;
    const nx: number = normals[o]!;
    const ny: number = normals[o + 1]!;
    const nz: number = normals[o + 2]!;
    let dx: number = 0;
    let dy: number = 0;
    let dz: number = 0;
    let least: number = 1;
    let bx: number = nx;
    let by: number = ny;
    let bz: number = nz;
    for (let k: number = start; k < start + ringSize; ++k) {
      const mo: number = 3 * nbrRaw[k]!;
      const mx: number = normals[mo]!;
      const my: number = normals[mo + 1]!;
      const mz: number = normals[mo + 2]!;
      const facingDot: number = nx * mx + ny * my + nz * mz;
      if (facingDot < least) {
        least = facingDot;
        bx = mx;
        by = my;
        bz = mz;
      }
      dx += positions[mo]! - px;
      dy += positions[mo + 1]! - py;
      dz += positions[mo + 2]! - pz;
    }
    if (ringSize > 0) {
      if (
        Math.abs(dx) < Infinity &&
        Math.abs(dy) < Infinity &&
        Math.abs(dz) < Infinity
      ) {
        if ((ringSize & (ringSize - 1)) === 0) {
          const inv: number = 1 / ringSize;
          dx *= inv;
          dy *= inv;
          dz *= inv;
        } else {
          dx /= ringSize;
          dy /= ringSize;
          dz /= ringSize;
        }
      } else {
        dx = 0;
        dy = 0;
        dz = 0;
        for (let k: number = start; k < start + ringSize; ++k) {
          const mo: number = 3 * nbrRaw[k]!;
          dx += (positions[mo]! - px) / ringSize;
          dy += (positions[mo + 1]! - py) / ringSize;
          dz += (positions[mo + 2]! - pz) / ringSize;
        }
      }
    }
    flat[id] = least > turnCreased ? 1 : 0;
    if (creased[id]) {
      const tx: number = ny * bz - nz * by;
      const ty: number = nz * bx - nx * bz;
      const tz: number = nx * by - ny * bx;
      const share: number =
        (dx * tx + dy * ty + dz * tz) / (tx * tx + ty * ty + tz * tz || 1);
      moves[o] = (share * tx) / 2;
      moves[o + 1] = (share * ty) / 2;
      moves[o + 2] = (share * tz) / 2;
    } else {
      const rise: number = dx * nx + dy * ny + dz * nz;
      moves[o] = (dx - rise * nx) / 2;
      moves[o + 1] = (dy - rise * ny) / 2;
      moves[o + 2] = (dz - rise * nz) / 2;
    }
  }
}
