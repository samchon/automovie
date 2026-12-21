import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanTrunkQuadrant,
} from "@automovie/interface";

import { prepareHumanTrunkQuadrantSector } from "./prepareHumanTrunkQuadrantSector";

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
  return prepareHumanTrunkQuadrantSector(a, b, t0, t1, speeds, shift)(t);
}
