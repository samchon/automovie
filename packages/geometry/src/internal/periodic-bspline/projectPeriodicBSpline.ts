import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IPeriodicBSplineTurns } from "./IPeriodicBSplineTurns";
import { periodicBSplineWeights } from "./periodicBSplineWeights";
import { preparePeriodicBSplineTurns } from "./preparePeriodicBSplineTurns";
import { transformPeriodicBSplineValues } from "./transformPeriodicBSplineValues";
import { cosBinary64 } from "../binary64/binary64Operations";

/**
 * Least-squares control points of samples at uniform phases, optionally
 * penalized by squared second differences that halve the response at
 * `cutoff` cycles per section, solved in the circulant system's Fourier basis.
 */
export function projectPeriodicBSpline(
  samples: readonly (readonly [number, number])[],
  count: number,
  cutoff?: number,
): number[] {
  const M: number = samples.length;
  if (M % count !== 0)
    throw new Error(
      `${M} samples are not a multiple of ${count} control points`,
    );

  // Right-hand side A^T b and the first row of the circulant A^T A.
  const rx: number[] = new Array<number>(count).fill(0);
  const rz: number[] = new Array<number>(count).fill(0);
  const g: number[] = new Array<number>(count).fill(0);
  samples.forEach((p: readonly [number, number], m: number): void => {
    const u: number = (m * count) / M;
    const i: number = Math.floor(u);
    const w: number[] = periodicBSplineWeights(u - i);
    for (let a: number = 0; a < 4; a++) {
      const ja: number = positiveModulo(i - 1 + a, count);
      rx[ja]! += w[a]! * p[0];
      rz[ja]! += w[a]! * p[1];

      // Every sample pattern repeats per span, so the products of one
      // span's samples, accumulated by offset, give the circulant row.
      if (i === 0)
        for (let b: number = 0; b < 4; b++)
          g[positiveModulo(b - a, count)]! += w[a]! * w[b]!;
    }
  });

  // Second-difference penalty, itself circulant [1, -4, 6, -4, 1], with
  // the weight that halves the response at the cutoff: the data
  // eigenvalue there equals the penalty eigenvalue there.
  if (cutoff !== undefined) {
    if (!(cutoff > 0 && cutoff <= count / 2))
      throw new Error(
        `A cutoff of ${cutoff} cycles is not above 0 and within the ${count / 2} that ${count} control points can carry`,
      );
    const omega: number = (2 * Math.PI * cutoff) / count;
    let data: number = 0;
    for (let k: number = 0; k < count; k++) data += g[k]! * cosBinary64(omega * k);
    const lambda: number = data / (2 - 2 * cosBinary64(omega)) ** 2;
    const stencil: [number, number][] = [
      [0, 6],
      [1, -4],
      [count - 1, -4],
      [2, 1],
      [count - 2, 1],
    ];
    for (const [k, v] of stencil) g[k]! += lambda * v;
  }

  // Eigenvalues of the circulant matrix and the solution per frequency.
  const turns: IPeriodicBSplineTurns = preparePeriodicBSplineTurns(count);
  const [lr, li] = transformPeriodicBSplineValues(g, turns);
  /** Solve the circulant system for a right side, per frequency. */
  function solve(r: number[]): number[] {
    const [rr, ri] = transformPeriodicBSplineValues(r, turns);
    const out: number[] = new Array<number>(count).fill(0);
    for (let q: number = 0; q < count; q++) {
      // Complex division (rr + i ri) / (lr + i li), then inverse DFT.
      const norm: number = lr[q]! * lr[q]! + li[q]! * li[q]!;
      const cr: number = (rr[q]! * lr[q]! + ri[q]! * li[q]!) / norm;
      const ci: number = (ri[q]! * lr[q]! - rr[q]! * li[q]!) / norm;
      for (let k: number = 0; k < count; k++)
        out[k]! +=
          (cr * turns.cos[q * count + k]! - ci * turns.sin[q * count + k]!) /
          count;
    }
    return out;
  }
  return [...solve(rx), ...solve(rz)];
}
