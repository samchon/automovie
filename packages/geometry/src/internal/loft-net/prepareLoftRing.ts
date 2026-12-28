type Vector = readonly [number, number, number];

/** Squares of the edges of an even triangle over its area. */
const EVEN: number = 4 * Math.sqrt(3);

/**
 * Precompute the tangent-plane affine area and quadratic edge-sum invariants of
 * every face in a vertex's ring once, so repeated Newton steps and line-search
 * halvings evaluate `readLoftRing` without re-reading neighbor positions,
 * recomputing opposing edges or cross products, or allocating 3D tuples.
 *
 * For `at = from + u * s + v * t` with orthonormal `(s, t)`:
 * - `area(u, v) = area0 + aS * u + aT * v`
 * - `edges(u, v) = edges0 + lS0 * u + lT0 * v + 2 * (u^2 + v^2)`
 * - `d(edges)/du = lS0 + 4 * u`, `d(edges)/dv = lT0 + 4 * v`
 */
export function prepareLoftRing({
  positions,
  facing,
  from: [x, y, z],
  axes: [[sx, sy, sz], [tx, ty, tz]],
  sides,
  round,
}: {
  readonly positions: ArrayLike<number>;
  readonly facing: ArrayLike<number>;
  readonly from: Vector;
  readonly axes: readonly [Vector, Vector];
  readonly sides: ArrayLike<number>;
  readonly round: number;
}): {
  readonly sum: (u: number, v: number) => number;
  readonly full: (
    u: number,
    v: number,
  ) => readonly [
    sum: number,
    slope: number,
    aside: number,
    bend: number,
    both: number,
    across: number,
  ];
} {
  const faceCount: number = sides.length / 2;
  // Packed 6 scalars per face: [area0, aS, aT, edges0, lS0, lT0].
  const coeffs: Float64Array = new Float64Array(6 * faceCount);
  const round2: number = round * round;
  for (let i: number = 0, k: number = 0, o: number = 0; i < sides.length; i += 2, k += 3, o += 6) {
    const b: number = 3 * sides[i]!;
    const c: number = 3 * sides[i + 1]!;
    const nx: number = facing[k]!;
    const ny: number = facing[k + 1]!;
    const nz: number = facing[k + 2]!;
    const px: number = positions[b]! - x;
    const py: number = positions[b + 1]! - y;
    const pz: number = positions[b + 2]! - z;
    const qx: number = positions[c]! - x;
    const qy: number = positions[c + 1]! - y;
    const qz: number = positions[c + 2]! - z;
    const ex: number = px - qx;
    const ey: number = py - qy;
    const ez: number = pz - qz;
    const area0: number =
      nx * (py * qz - pz * qy) +
      ny * (pz * qx - px * qz) +
      nz * (px * qy - py * qx);
    const edges0: number =
      px * px + py * py + pz * pz +
      qx * qx + qy * qy + qz * qz +
      ex * ex + ey * ey + ez * ez;
    const ax: number = ey * nz - ez * ny;
    const ay: number = ez * nx - ex * nz;
    const az: number = ex * ny - ey * nx;
    const lx: number = -2 * (px + qx);
    const ly: number = -2 * (py + qy);
    const lz: number = -2 * (pz + qz);
    coeffs[o] = area0;
    coeffs[o + 1] = ax * sx + ay * sy + az * sz;
    coeffs[o + 2] = ax * tx + ay * ty + az * tz;
    coeffs[o + 3] = edges0;
    coeffs[o + 4] = lx * sx + ly * sy + lz * sz;
    coeffs[o + 5] = lx * tx + ly * ty + lz * tz;
  }

  return {
    sum(u: number, v: number): number {
      let total: number = 0;
      const quad: number = 2 * (u * u + v * v);
      for (let o: number = 0; o < coeffs.length; o += 6) {
        const area: number = coeffs[o]! + coeffs[o + 1]! * u + coeffs[o + 2]! * v;
        const edges: number =
          coeffs[o + 3]! + coeffs[o + 4]! * u + coeffs[o + 5]! * v + quad;
        const root: number = Math.sqrt(round2 + area * area);
        const held: number =
          area < 0 ? round2 / (2 * (root - area)) : (area + root) / 2;
        const form: number = edges / (EVEN * held);
        total += form * form;
      }
      return total;
    },

    full(
      u: number,
      v: number,
    ): readonly [number, number, number, number, number, number] {
      let total: number = 0;
      let gs: number = 0;
      let gt: number = 0;
      let ss: number = 0;
      let st: number = 0;
      let tt: number = 0;
      const quad: number = 2 * (u * u + v * v);
      const du4: number = 4 * u;
      const dv4: number = 4 * v;
      for (let o: number = 0; o < coeffs.length; o += 6) {
        const as: number = coeffs[o + 1]!;
        const at2: number = coeffs[o + 2]!;
        const area: number = coeffs[o]! + as * u + at2 * v;
        const edges: number =
          coeffs[o + 3]! + coeffs[o + 4]! * u + coeffs[o + 5]! * v + quad;
        const root: number = Math.sqrt(round2 + area * area);
        const held: number =
          area < 0 ? round2 / (2 * (root - area)) : (area + root) / 2;
        const form: number = edges / (EVEN * held);
        total += form * form;
        const ls: number = coeffs[o + 4]! + du4;
        const lt: number = coeffs[o + 5]! + dv4;
        const speed: number = root > 0 ? held / root : 1;
        const bend: number = root > 0 ? round2 / (2 * root * root * root) : 0;
        const first: number = speed / held;
        const second: number = bend / held;
        const curve: number = edges * (2 * first * first - second);
        const scale: number = 1 / (EVEN * held);
        const ds: number = scale * (ls - edges * first * as);
        const dt: number = scale * (lt - edges * first * at2);
        gs += 2 * form * ds;
        gt += 2 * form * dt;
        ss += 2 * (ds * ds + form * scale * (4 - 2 * first * ls * as + curve * as * as));
        st += 2 * (ds * dt + form * scale * (-first * (ls * at2 + lt * as) + curve * as * at2));
        tt += 2 * (dt * dt + form * scale * (4 - 2 * first * lt * at2 + curve * at2 * at2));
      }
      return [total, gs, gt, ss, st, tt];
    },
  };
}
