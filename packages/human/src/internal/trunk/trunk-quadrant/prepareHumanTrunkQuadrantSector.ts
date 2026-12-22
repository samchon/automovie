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

  const pa0: number = pa[0]!;
  const pa1: number = pa[1]!;
  const va0: number = va[0]!;
  const va1: number = va[1]!;
  const aa0: number = aa[0]!;
  const aa1: number = aa[1]!;
  const pb0: number = pb[0]!;
  const pb1: number = pb[1]!;
  const vb0: number = vb[0]!;
  const vb1: number = vb[1]!;
  const ab0: number = ab[0]!;
  const ab1: number = ab[1]!;
  const invH: number = 1 / H;
  const invH2: number = 1 / (H * H);

  return (t: number): IAutoMovieHumanTrunkQuadrant.SectorResult => {
    const [w, d, dd] = basis ? basis(t) : humanTrunkQuadrantWeights((t - t0) / H);
    const w0: number = w[0]!;
    const w1: number = w[1]!;
    const w2: number = w[2]!;
    const w3: number = w[3]!;
    const w4: number = w[4]!;
    const w5: number = w[5]!;
    const d0: number = d[0]!;
    const d1w: number = d[1]!;
    const d2w: number = d[2]!;
    const d3: number = d[3]!;
    const d4: number = d[4]!;
    const d5: number = d[5]!;
    const dd0: number = dd[0]!;
    const dd1: number = dd[1]!;
    const dd2: number = dd[2]!;
    const dd3: number = dd[3]!;
    const dd4: number = dd[4]!;
    const dd5: number = dd[5]!;
    let p0: number = w0 * pa0 + w1 * va0 + w2 * aa0 + w3 * ab0 + w4 * vb0 + w5 * pb0;
    const p1: number = w0 * pa1 + w1 * va1 + w2 * aa1 + w3 * ab1 + w4 * vb1 + w5 * pb1;
    let v0: number = (d0 * pa0 + d1w * va0 + d2w * aa0 + d3 * ab0 + d4 * vb0 + d5 * pb0) * invH;
    const v1: number = (d0 * pa1 + d1w * va1 + d2w * aa1 + d3 * ab1 + d4 * vb1 + d5 * pb1) * invH;
    let a0: number = (dd0 * pa0 + dd1 * va0 + dd2 * aa0 + dd3 * ab0 + dd4 * vb0 + dd5 * pb0) * invH2;
    const a1: number = (dd0 * pa1 + dd1 * va1 + dd2 * aa1 + dd3 * ab1 + dd4 * vb1 + dd5 * pb1) * invH2;
    if (shift !== null) {
      const [f0, f1, f2] = shift(p1);
      p0 += f0;
      v0 += f1 * v1;
      a0 += f2 * v1 * v1 + f1 * a1;
    }
    return [[p0, p1], [v0, v1], [a0, a1]];
  };
}
