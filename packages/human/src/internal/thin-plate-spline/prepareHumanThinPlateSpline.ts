import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanThinPlateSpline } from "./IHumanThinPlateSpline";

/**
 * Prepare the thin-plate spline that carries each source landmark onto its
 * target with minimum bending energy (Bookstein 1989).
 *
 * In three dimensions the spline's kernel is `U(r) = r`, the fundamental
 * solution of the biharmonic equation there. The image of `p` is
 * `a0 + A p + sum_i w_i |p - x_i|`, whose kernel weights `w` and affine part
 * `(a0, A)` solve `[K P; P' 0] [w; a] = [y; 0]` with `K_ij = |x_i - x_j|` and
 * `P_i = (1, x_i)`, one right side per image axis. Landmarks that a single
 * affine map carries leave `w` zero, so identical sets give the identity.
 *
 * The kernel `|r|` has no derivative at a landmark, so the map bends to a
 * point there; `linear`, the affine part alone, is the stretch and turn the
 * whole set shares. The kernel `|r|^3` is the fundamental solution of the
 * triharmonic equation. Its map has continuous curvature everywhere, which a
 * surface needs, and the same affine conditions fix it.
 *
 * @param source The source landmarks, at least four and not coplanar.
 * @param target Their images, in the same order.
 * @param power Power of the distance in the kernel.
 * @returns The spline.
 */
export function prepareHumanThinPlateSpline(
  source: readonly (readonly number[])[],
  target: readonly (readonly number[])[],
  power: 1 | 3 = 1,
): IHumanThinPlateSpline {
  const kernel = (r: number): number => (power === 1 ? r : r * r * r);
  const n: number = source.length;
  if (n < 4 || target.length !== n)
    throw new Error(
      `A thin-plate spline needs at least four landmark pairs; got ${n} and ${target.length}`,
    );

  // Snapshot source landmarks once during preparation so neither the Gram
  // matrix build nor map() re-reads caller arrays or drifts if the caller
  // mutates `source` after preparation.
  const sourceCoords: Float64Array = new Float64Array(3 * n);
  for (let i: number = 0; i < n; ++i) {
    const landmark: readonly number[] = source[i]!;
    const o: number = 3 * i;
    sourceCoords[o] = landmark[0]!;
    sourceCoords[o + 1] = landmark[1]!;
    sourceCoords[o + 2] = landmark[2]!;
  }

  const size: number = n + 4;
  const rows: number[][] = Array.from({ length: size }, (): number[] =>
    new Array<number>(size).fill(0),
  );
  for (let i: number = 0; i < n; ++i) {
    const oi: number = 3 * i;
    const ix: number = sourceCoords[oi]!;
    const iy: number = sourceCoords[oi + 1]!;
    const iz: number = sourceCoords[oi + 2]!;
    const rowI: number[] = rows[i]!;
    for (let j: number = i + 1; j < n; ++j) {
      const oj: number = 3 * j;
      const d: number = kernel(
        AutoMovieGeometryMath.hypot(
          ix - sourceCoords[oj]!,
          iy - sourceCoords[oj + 1]!,
          iz - sourceCoords[oj + 2]!,
        ),
      );
      rowI[j] = d;
      rows[j]![i] = d;
    }
    rowI[n] = 1;
    rowI[n + 1] = ix;
    rowI[n + 2] = iy;
    rowI[n + 3] = iz;
    rows[n]![i] = 1;
    rows[n + 1]![i] = ix;
    rows[n + 2]![i] = iy;
    rows[n + 3]![i] = iz;
  }
  const solve: ((right: readonly number[]) => number[]) | null =
    AutoMovieGeometryMath.prepareLinearSystem(rows);
  if (solve === null)
    throw new Error("The thin-plate spline's landmarks are degenerate");

  // Read each target coordinate once into three zero-padded right-hand sides.
  const rhs0: number[] = new Array<number>(size).fill(0);
  const rhs1: number[] = new Array<number>(size).fill(0);
  const rhs2: number[] = new Array<number>(size).fill(0);
  for (let i: number = 0; i < n; ++i) {
    const image: readonly number[] = target[i]!;
    rhs0[i] = image[0]!;
    rhs1[i] = image[1]!;
    rhs2[i] = image[2]!;
  }
  const s0: number[] = solve(rhs0);
  const s1: number[] = solve(rhs1);
  const s2: number[] = solve(rhs2);

  // Pack solved kernel weights and affine part into flat snapshots so map()
  // computes each landmark distance once across all three axes (n instead of
  // 3n) while preserving exact per-axis IEEE-754 summation order.
  const weights: Float64Array = new Float64Array(3 * n);
  for (let i: number = 0; i < n; ++i) {
    const o: number = 3 * i;
    weights[o] = s0[i]!;
    weights[o + 1] = s1[i]!;
    weights[o + 2] = s2[i]!;
  }
  const a00: number = s0[n]!;
  const a01: number = s0[n + 1]!;
  const a02: number = s0[n + 2]!;
  const a03: number = s0[n + 3]!;
  const a10: number = s1[n]!;
  const a11: number = s1[n + 1]!;
  const a12: number = s1[n + 2]!;
  const a13: number = s1[n + 3]!;
  const a20: number = s2[n]!;
  const a21: number = s2[n + 1]!;
  const a22: number = s2[n + 2]!;
  const a23: number = s2[n + 3]!;
  const linear: readonly number[] = Object.freeze([
    a01,
    a02,
    a03,
    a11,
    a12,
    a13,
    a21,
    a22,
    a23,
  ]);

  return {
    map: (point: readonly number[], out: number[]): number[] => {
      const px: number = point[0]!;
      const py: number = point[1]!;
      const pz: number = point[2]!;
      let v0: number = a00 + a01 * px + a02 * py + a03 * pz;
      let v1: number = a10 + a11 * px + a12 * py + a13 * pz;
      let v2: number = a20 + a21 * px + a22 * py + a23 * pz;
      for (let i: number = 0; i < n; ++i) {
        const o: number = 3 * i;
        const r: number = kernel(
          AutoMovieGeometryMath.hypot(
            px - sourceCoords[o]!,
            py - sourceCoords[o + 1]!,
            pz - sourceCoords[o + 2]!,
          ),
        );
        v0 += weights[o]! * r;
        v1 += weights[o + 1]! * r;
        v2 += weights[o + 2]! * r;
      }
      out[0] = v0;
      out[1] = v1;
      out[2] = v2;
      return out;
    },
    linear,
  };
}
