import { AutoMovieEngineStationHermite } from "@automovie/engine";
import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanTrunkQuadrant,
} from "@automovie/interface";

import { humanSeamAdopt } from "../../seam/seam/humanSeamAdopt";

/**
 * The jet of a sector at a phase: the quintic Hermite between its two
 * guides' jets over the phases `[t0, t1]`, each end leaving at its guide's
 * speed, plus a displacement along x given as a function of z, per radian.
 *
 * @param a Guide at `t0`, its jet without the displacement.
 * @param b Guide at `t1`, likewise.
 * @param t0 Phase of the first guide.
 * @param t1 Phase of the second guide.
 * @param speeds Each end's speed, mm per radian of phase.
 * @param t Phase, radians, between `t0` and `t1`.
 * @param shift Displacement along x by z, `[f, f_z, f_zz]`, already signed for the side; null for none.
 * @returns `[point, first derivative, second derivative]` in `[x, z]`.
 */
export function humanTrunkQuadrantSector(
  a: IAutoMovieArcLengthJet,
  b: IAutoMovieArcLengthJet,
  t0: number,
  t1: number,
  speeds: IAutoMovieHumanTrunkQuadrant.SectorSpeeds,
  t: number,
  shift: IAutoMovieHumanTrunkQuadrant.SectorShift,
): IAutoMovieHumanTrunkQuadrant.SectorResult {
  const H: number = t1 - t0;
  const [pa, va, aa]: [number[], number[], number[]] =
    humanSeamAdopt(a, speeds[0] * H);
  const [pb, vb, ab]: [number[], number[], number[]] =
    humanSeamAdopt(b, speeds[1] * H);
  const u: number = (t - t0) / H;

  // The station rule's quintic weights over a unit interval, ordered
  // [f_a, f'_a, f''_a, f''_b, f'_b, f_b].
  function value(order: 0 | 1 | 2): number[] {
    const w: number[] = AutoMovieEngineStationHermite.weights(
      u,
      1,
      order,
      true,
    );

    return [0, 1].map(
      (k: number): number =>
        w[0]! * pa[k]! +
        w[1]! * va[k]! +
        w[2]! * aa[k]! +
        w[3]! * ab[k]! +
        w[4]! * vb[k]! +
        w[5]! * pb[k]!,
    );
  }
  const p: number[] = value(0);
  const d1: number[] = value(1).map((v: number): number => v / H);
  const d2: number[] = value(2).map((v: number): number => v / (H * H));
  if (shift === null) return [p, d1, d2];

  // x + f(z(t)) by the chain rule through z(t).
  const [f0, f1, f2]: [number, number, number] = shift(p[1]!);

  return [
    [p[0]! + f0, p[1]!],
    [d1[0]! + f1 * d1[1]!, d1[1]!],
    [d2[0]! + f2 * d1[1]! * d1[1]! + f1 * d2[1]!, d2[1]!],
  ];
}
