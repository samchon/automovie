import { AutoMovieEngineStationHermite } from "@automovie/engine";
import type { IAutoMovieArcLengthJet, IAutoMovieHumanTrunkQuadrant } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";

export function sector(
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
    AutoMovieHumanSeam.adopt(a, speeds[0] * H);
  const [pb, vb, ab]: [number[], number[], number[]] =
    AutoMovieHumanSeam.adopt(b, speeds[1] * H);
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
