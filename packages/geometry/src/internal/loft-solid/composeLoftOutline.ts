import { multiplyBernsteinScalar } from "../bernstein-polynomials/multiplyBernsteinScalar";
import type { prepareLoftCurves } from "./prepareLoftCurves";
import { readLoftPassageRates } from "./readLoftPassageRates";

/** Numbers that hold a piece of an outline: ten control points of a polynomial of degree nine. */
const PIECE: number = 30;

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
  for (let j: number = 0; j < m; ++j) {
    const next: number = (j + 1) % m;
    const square: number = (own[j + 1]! - own[j]!) * (own[j + 1]! - own[j]!);
    const [leave, reach]: [number, number] = readLoftPassageRates(outline, phases, j);
    // The share of the own chord that is passed, and the share that is left.
    const passed: number[] = [0, leave / 3, 1 - reach / 3, 1];
    const left: number[] = [1, 1 - leave / 3, reach / 3, 0];
    const both: number[] = multiplyBernsteinScalar(left, passed);
    const leaving: number[] = multiplyBernsteinScalar(left, left);
    const reaching: number[] = multiplyBernsteinScalar(passed, passed);
    const weights: readonly number[][] = [
      multiplyBernsteinScalar(leaving, left), multiplyBernsteinScalar(both, left),
      multiplyBernsteinScalar(both, passed), multiplyBernsteinScalar(reaching, passed),
    ];
    for (let a: number = 0; a < 3; ++a) {
      const p: number = points[3 * j + a]!;
      const q: number = points[3 * next + a]!;
      const s: number = square * starts[3 * j + a]!;
      const t: number = square * ends[3 * next + a]!;
      const second: number = (2 * p + q) - (2 * s + t) / 6;
      const third: number = (p + 2 * q) - (s + 2 * t) / 6;
      for (let k: number = 0; k < 10; ++k)
        out[j * PIECE + 3 * k + a] =
          p * weights[0]![k]! + second * weights[1]![k]! + third * weights[2]![k]! + q * weights[3]![k]!;
    }
  }
  return out;
}
