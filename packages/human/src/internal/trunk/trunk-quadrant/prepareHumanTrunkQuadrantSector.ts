import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanTrunkQuadrant,
} from "@automovie/interface";

import { humanSeamAdopt } from "../../seam/seam/humanSeamAdopt";
import { humanTrunkQuadrantWeights } from "./humanTrunkQuadrantWeights";

/** Convert both guide jets to the unit interval once for all phases of a sector. */
export function prepareHumanTrunkQuadrantSector(
  a: IAutoMovieArcLengthJet,
  b: IAutoMovieArcLengthJet,
  t0: number,
  t1: number,
  speeds: IAutoMovieHumanTrunkQuadrant.SectorSpeeds,
  shift: IAutoMovieHumanTrunkQuadrant.SectorShift,
  basis?: (t: number) => ReturnType<typeof humanTrunkQuadrantWeights>,
): IAutoMovieHumanTrunkQuadrant.BetweenResult {
  const H: number = t1 - t0;
  const [pa, va, aa]: [number[], number[], number[]] =
    humanSeamAdopt(a, speeds[0] * H);
  const [pb, vb, ab]: [number[], number[], number[]] =
    humanSeamAdopt(b, speeds[1] * H);

  function value(w: readonly number[], k: number): number {
    return w[0]! * pa[k]! +
      w[1]! * va[k]! +
      w[2]! * aa[k]! +
      w[3]! * ab[k]! +
      w[4]! * vb[k]! +
      w[5]! * pb[k]!;
  }
  return (t: number): IAutoMovieHumanTrunkQuadrant.SectorResult => {
    const [w, d, dd] = basis ? basis(t) : humanTrunkQuadrantWeights((t - t0) / H);
    const p: number[] = [value(w, 0), value(w, 1)];
    const d1: number[] = [value(d, 0) / H, value(d, 1) / H];
    const d2: number[] = [value(dd, 0) / (H * H), value(dd, 1) / (H * H)];
    if (shift !== null) {
      const [f0, f1, f2] = shift(p[1]!);
      p[0] = p[0]! + f0;
      d1[0] = d1[0]! + f1 * d1[1]!;
      d2[0] = d2[0]! + f2 * d1[1]! * d1[1]! + f1 * d2[1]!;
    }
    return [p, d1, d2];
  };
}
