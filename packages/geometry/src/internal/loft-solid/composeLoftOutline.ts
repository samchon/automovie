import type { prepareLoftCurves } from "./prepareLoftCurves";
import { readLoftPassageRates } from "./readLoftPassageRates";

/** Numbers that hold a piece of an outline: ten control points of a polynomial of degree nine. */
const PIECE: number = 30;

const BIN3: readonly number[] = [1, 3, 3, 1];
const BIN6: readonly number[] = [1, 6, 15, 20, 15, 6, 1];
const BIN9: readonly number[] = [1, 9, 36, 84, 126, 126, 84, 36, 9, 1];

// Precomputed exact binomial convolution ratios matching `multiplyBernsteinScalar`.
const W33: Float64Array = ((): Float64Array => {
  const table: Float64Array = new Float64Array(7 * 4);
  for (let k: number = 0; k <= 6; ++k) {
    const denom: number = BIN6[k]!;
    const start: number = k > 3 ? k - 3 : 0;
    const end: number = k < 3 ? k : 3;
    for (let i: number = start; i <= end; ++i)
      table[k * 4 + i] = (BIN3[i]! * BIN3[k - i]!) / denom;
  }
  return table;
})();

const W63: Float64Array = ((): Float64Array => {
  const table: Float64Array = new Float64Array(10 * 7);
  for (let k: number = 0; k <= 9; ++k) {
    const denom: number = BIN9[k]!;
    const start: number = k > 3 ? k - 3 : 0;
    const end: number = k < 6 ? k : 6;
    for (let i: number = start; i <= end; ++i)
      table[k * 7 + i] = (BIN6[i]! * BIN3[k - i]!) / denom;
  }
  return table;
})();

function mul33(a: Float64Array, b: Float64Array, out: Float64Array): void {
  for (let k: number = 0; k <= 6; ++k) {
    const start: number = k > 3 ? k - 3 : 0;
    const end: number = k < 3 ? k : 3;
    const row: number = k * 4;
    let sum: number = 0;
    for (let i: number = start; i <= end; ++i)
      sum += W33[row + i]! * a[i]! * b[k - i]!;
    out[k] = sum;
  }
}

function mul63(a: Float64Array, b: Float64Array, out: Float64Array): void {
  for (let k: number = 0; k <= 9; ++k) {
    const start: number = k > 3 ? k - 3 : 0;
    const end: number = k < 6 ? k : 6;
    const row: number = k * 7;
    let sum: number = 0;
    for (let i: number = start; i <= end; ++i)
      sum += W63[row + i]! * a[i]! * b[k - i]!;
    out[k] = sum;
  }
}

/**
 * Write the closed curve of a sketch as one polynomial for each of its pieces.
 *
 * The cubic along the chords follows a cubic passage of the common phase, which makes degree
 * nine. The share of a piece counts that phase, so all sketches of a loft share it.
 *
 * @returns Ten control points for each piece, three numbers each.
 */
export function composeLoftOutline(
  outline: NonNullable<ReturnType<ReturnType<typeof prepareLoftCurves>["prepareRow"]>>,
  phases: readonly number[],
): Float64Array {
  const { own, points, starts, ends } = outline;
  const m: number = own.length - 1;
  const out: Float64Array = new Float64Array(m * PIECE);
  const passed: Float64Array = new Float64Array(4);
  const left: Float64Array = new Float64Array(4);
  const both: Float64Array = new Float64Array(7);
  const leaving: Float64Array = new Float64Array(7);
  const reaching: Float64Array = new Float64Array(7);
  const w0: Float64Array = new Float64Array(10);
  const w1: Float64Array = new Float64Array(10);
  const w2: Float64Array = new Float64Array(10);
  const w3: Float64Array = new Float64Array(10);
  passed[0] = 0;
  passed[3] = 1;
  left[0] = 1;
  left[3] = 0;
  for (let j: number = 0; j < m; ++j) {
    const next: number = (j + 1) % m;
    const step: number = own[j + 1]! - own[j]!;
    const square: number = step * step;
    const rates: [number, number] = readLoftPassageRates(outline, phases, j);
    const leaveThird: number = rates[0] / 3;
    const reachThird: number = rates[1] / 3;
    // The share of the own chord that is passed, and the share that is left.
    passed[1] = leaveThird;
    passed[2] = 1 - reachThird;
    left[1] = 1 - leaveThird;
    left[2] = reachThird;
    mul33(left, passed, both);
    mul33(left, left, leaving);
    mul33(passed, passed, reaching);
    mul63(leaving, left, w0);
    mul63(both, left, w1);
    mul63(both, passed, w2);
    mul63(reaching, passed, w3);
    const jPiece: number = j * PIECE;
    const j3: number = 3 * j;
    const next3: number = 3 * next;
    for (let a: number = 0; a < 3; ++a) {
      const p: number = points[j3 + a]!;
      const q: number = points[next3 + a]!;
      const s: number = square * starts[j3 + a]!;
      const t: number = square * ends[next3 + a]!;
      const second: number = (2 * p + q) - (2 * s + t) / 6;
      const third: number = (p + 2 * q) - (s + 2 * t) / 6;
      for (let k: number = 0; k < 10; ++k)
        out[jPiece + 3 * k + a] =
          p * w0[k]! + second * w1[k]! + third * w2[k]! + q * w3[k]!;
    }
  }
  return out;
}
