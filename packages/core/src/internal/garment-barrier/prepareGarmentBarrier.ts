import type { IGarmentPair } from "./IGarmentPair";
import { classifyGarmentPair } from "./classifyGarmentPair";
import { differentiateGarmentCross } from "./differentiateGarmentCross";
import { differentiateGarmentPair } from "./differentiateGarmentPair";
import { garmentPairBasis } from "./garmentPairBasis";
import { garmentPairShapes } from "./garmentPairShapes";
import { measureGarmentPair } from "./measureGarmentPair";
import { projectSemidefinite } from "./projectSemidefinite";
import { readGarmentPair } from "./readGarmentPair";

/**
 * An orthonormal basis of four vertices' relative motions. A distance
 * ignores common translation, so projecting a stencil's Hessian here
 * equals the source's projection over all twelve coordinates.
 */
const RELATIVE: readonly (readonly [number, number, number, number])[] = [
  [0.5, 0.5, -0.5, -0.5],
  [0.5, -0.5, 0.5, -0.5],
  [0.5, -0.5, -0.5, 0.5],
];
const EVERY: readonly number[] = [0, 1, 2, 3];

/**
 * The incremental potential contact barrier of Codim-IPC 9c6cbe3a
 * (Apache-2.0), `Library/FEM/IPC.h`, `Compute_Barrier` with its gradient
 * and Hessian, and `Library/Math/BARRIER.h`.
 *
 * For a squared distance `s` and an offset `o`, with `d = s - o^2` and
 * `m = a^2 + 2 a o` at the activation distance `a`, each pair stores
 * `-k (d - m)^2 ln(d / m)`. Nearly parallel edges multiply it by the
 * mollifier `(2 - c / e) c / e` of `Math/Distance/EDGE_EDGE_MOLLIFIER.h`.
 */
export function prepareGarmentBarrier(activation: number): {
  /** Stored energy over the pairs, or null once a pair meets its offset. */
  energy: (pairs: readonly IGarmentPair[], positions: ArrayLike<number>) => number | null;
  /**
   * Emit each pair's vertex gradients and projected Hessian blocks, per unit
   * stiffness. Return false when a projection does not converge.
   */
  differentiate: (
    pairs: readonly IGarmentPair[],
    positions: ArrayLike<number>,
    force: (vertex: number, x: number, y: number, z: number) => void,
    block?: (row: number, column: number, values: Float64Array) => void,
  ) => boolean;
  /** Each pair's squared distance less its squared offset, as `Compute_Min_Dist2` lists them. */
  slacks: (pairs: readonly IGarmentPair[], positions: ArrayLike<number>) => Float64Array;
} {
  const y: Float64Array = new Float64Array(9);
  const gradient: Float64Array = new Float64Array(9);
  const hessian: Float64Array = new Float64Array(81);
  const slope: Float64Array = new Float64Array(9);
  const curve: Float64Array = new Float64Array(81);
  const relative: Float64Array = new Float64Array(81);
  const scratch: Float64Array = new Float64Array(81);
  const vectors: Float64Array = new Float64Array(81);
  const values: Float64Array = new Float64Array(27);
  const emitted: Float64Array = new Float64Array(9);
  // RELATIVE is orthonormal and the basis rows sum to zero, so
  // basis = frames * RELATIVE.
  const frames = {
    point: garmentPairBasis.point.map((row) => RELATIVE.map((unit) =>
      row.reduce<number>((sum, value, i) => sum + value * unit[i]!, 0))),
    edges: garmentPairBasis.edges.map((row) => RELATIVE.map((unit) =>
      row.reduce<number>((sum, value, i) => sum + value * unit[i]!, 0))),
  };

  function square(pair: IGarmentPair, positions: ArrayLike<number>): number {
    readGarmentPair(pair.edges, pair.vertices, positions, y);
    // A pair kept from an earlier pose can change its closest feature.
    return measureGarmentPair(pair.edges, classifyGarmentPair(pair.edges, y), y);
  }

  return {
    energy: (pairs, positions): number | null => {
      let sum: number = 0;
      for (const pair of pairs) {
        readGarmentPair(pair.edges, pair.vertices, positions, y);
        const { offset, parallel } = pair;
        const d: number = measureGarmentPair(pair.edges, pair.type, y) - offset * offset;
        const m: number = activation * activation + 2 * activation * offset;
        if (!(d > 0)) return null;
        if (d >= m) continue;
        let weight: number = 1;
        if (parallel) {
          const nx: number = y[1]! * y[5]! - y[2]! * y[4]!;
          const ny: number = y[2]! * y[3]! - y[0]! * y[5]!;
          const nz: number = y[0]! * y[4]! - y[1]! * y[3]!;
          const ratio: number = (nx * nx + ny * ny + nz * nz) / parallel;
          weight = (2 - ratio) * ratio;
        }
        sum -= weight * (d - m) ** 2 * Math.log(d / m);
      }
      return sum;
    },
    differentiate: (pairs, positions, force, block): boolean => {
      for (const { edges, vertices, type, offset, parallel } of pairs) {
        readGarmentPair(edges, vertices, positions, y);
        const d: number = differentiateGarmentPair(edges, type, y, gradient, hessian) -
          offset * offset;
        const m: number = activation * activation + 2 * activation * offset;
        if (d >= m) continue;
        const log: number = Math.log(d / m);
        const t: number = d - m;
        const b1: number = -2 * t * log - t * t / d;
        const b2: number = -2 * log - 4 * t / d + (t / d) ** 2;
        if (parallel) {
          const c: number = differentiateGarmentCross(y, slope, curve);
          const ratio: number = c / parallel;
          const e0: number = (2 - ratio) * ratio;
          const e1: number = 2 * (1 - ratio) / parallel;
          const e2: number = -2 / (parallel * parallel);
          const b0: number = -t * t * log;
          for (let i: number = 0; i < 9; ++i)
            for (let j: number = 0; j < 9; ++j)
              hessian[9 * i + j] =
                b0 * (e2 * slope[i]! * slope[j]! + e1 * curve[9 * i + j]!) +
                e1 * b1 * (slope[i]! * gradient[j]! + gradient[i]! * slope[j]!) +
                e0 * (b2 * gradient[i]! * gradient[j]! + b1 * hessian[9 * i + j]!);
          for (let i: number = 0; i < 9; ++i)
            gradient[i] = e1 * b0 * slope[i]! + e0 * b1 * gradient[i]!;
        } else {
          for (let i: number = 0; i < 9; ++i)
            for (let j: number = 0; j < 9; ++j)
              hessian[9 * i + j] = b2 * gradient[i]! * gradient[j]! + b1 * hessian[9 * i + j]!;
          for (let i: number = 0; i < 9; ++i) gradient[i]! *= b1;
        }
        const basis = edges ? garmentPairBasis.edges : garmentPairBasis.point;
        const active: readonly number[] = parallel ? EVERY
          : (edges ? garmentPairShapes.edges : garmentPairShapes.point)[type]!.vertices;
        for (const i of active) {
          let fx: number = 0;
          let fy: number = 0;
          let fz: number = 0;
          for (let k: number = 0; k < 3; ++k) {
            const weight: number = basis[k]![i]!;
            fx += weight * gradient[3 * k]!;
            fy += weight * gradient[3 * k + 1]!;
            fz += weight * gradient[3 * k + 2]!;
          }
          force(vertices[i]!, fx, fy, fz);
        }
        if (!block) continue;
        restrict(edges ? frames.edges : frames.point);
        if (!projectSemidefinite(9, relative, vectors, values)) return false;
        for (const i of active)
          for (const j of active) {
            if (vertices[i]! < vertices[j]!) continue;
            emitted.fill(0);
            for (let k: number = 0; k < 3; ++k)
              for (let l: number = 0; l < 3; ++l) {
                const weight: number = RELATIVE[k]![i]! * RELATIVE[l]![j]!;
                for (let p: number = 0; p < 3; ++p)
                  for (let q: number = 0; q < 3; ++q)
                    emitted[3 * p + q]! += weight * relative[9 * (3 * k + p) + 3 * l + q]!;
              }
            block(vertices[i]!, vertices[j]!, emitted);
          }
      }
      return true;
    },
    slacks: (pairs, positions): Float64Array =>
      Float64Array.from(pairs, (pair) => square(pair, positions) - pair.offset * pair.offset),
  };

  /** Write `frame^T hessian frame` into `relative`. */
  function restrict(frame: readonly (readonly number[])[]): void {
    for (let k: number = 0; k < 3; ++k)
      for (let p: number = 0; p < 3; ++p)
        for (let j: number = 0; j < 9; ++j) {
          let sum: number = 0;
          for (let l: number = 0; l < 3; ++l)
            sum += frame[l]![k]! * hessian[9 * (3 * l + p) + j]!;
          scratch[9 * (3 * k + p) + j] = sum;
        }
    for (let i: number = 0; i < 9; ++i)
      for (let k: number = 0; k < 3; ++k)
        for (let q: number = 0; q < 3; ++q) {
          let sum: number = 0;
          for (let l: number = 0; l < 3; ++l)
            sum += scratch[9 * i + 3 * l + q]! * frame[l]![k]!;
          relative[9 * i + 3 * k + q] = sum;
        }
  }
}
