import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { IHumanTrunkLengthNeckTop } from "./IHumanTrunkLengthNeckTop";
import type { IHumanTrunkLengthParams } from "./IHumanTrunkLengthParams";
import { evaluateHumanNeckMove } from "./evaluateHumanNeckMove";
import { evaluateHumanNeckTopStation } from "./evaluateHumanNeckTopStation";

/**
 * Construct anterior and posterior bicubic quasi-interpolant relief nets along
 * `tangent` that transform the level neck-length ramp into each phase's oblique
 * head-underside ramp (`Derived` cubic B-spline quasi-interpolation over
 * `Own` / `ESTIMATE` neck-top stations).
 *
 * Returns an empty array when `neckDeltaMm === 0`.
 */
export function buildHumanNeckLengthReliefs(
  neckDeltaMm: number,
  tangent: Readonly<AutoMovieVector3Tuple>,
  params: IHumanTrunkLengthParams,
): IAutoMovieLoftRelief[] {
  if (params.reliefStationSpacingMm <= 0 || params.reliefPhaseSpacingRad <= 0)
    throw new Error("neck length relief grid spacings must be positive");
  const neckTop: IHumanTrunkLengthNeckTop = params.neckTop;
  const suprasternaleStationMm: number = params.suprasternaleStationMm;
  if (
    neckTop.front <= suprasternaleStationMm ||
    neckTop.side <= suprasternaleStationMm ||
    neckTop.back <= suprasternaleStationMm
  )
    throw new Error(
      "neck top stations (front, side, back) must exceed suprasternaleStationMm",
    );
  const [from, to]: readonly [number, number] = neckTop.flat;
  if (from <= 0 || to <= from || to >= Math.PI)
    throw new Error("neck top flat band must satisfy 0 < flat[0] < flat[1] < pi");

  if (neckDeltaMm === 0) return [];

  const netMm: number = params.reliefStationSpacingMm;
  const netRad: number = params.reliefPhaseSpacingRad;
  const maxTop: number = Math.max(neckTop.front, neckTop.side, neckTop.back);
  const stations: IAutoMovieLoftRelief.IRange = {
    start: suprasternaleStationMm - 3 * netMm,
    end: maxTop + 3 * netMm,
  };

  function correction(s: number, t: number): number {
    const topAtPhase: number = evaluateHumanNeckTopStation(t, neckTop);
    const scaled: number =
      suprasternaleStationMm +
      ((s - suprasternaleStationMm) * (neckTop.side - suprasternaleStationMm)) /
        (topAtPhase - suprasternaleStationMm);
    return (
      evaluateHumanNeckMove(scaled, params)[0] -
      evaluateHumanNeckMove(s, params)[0]
    );
  }

  const weights: readonly number[] = [-1 / 6, 8 / 6, -1 / 6];

  function buildNet(
    name: string,
    phases: IAutoMovieLoftRelief.IRange,
  ): IAutoMovieLoftRelief {
    const rows: number =
      Math.ceil((stations.end - stations.start) / netMm) + 3;
    const columns: number =
      Math.ceil((phases.end - phases.start) / netRad) + 3;
    function at(k: number, l: number): number {
      return correction(
        stations.start + ((k - 1) / (rows - 3)) * (stations.end - stations.start),
        phases.start + ((l - 1) / (columns - 3)) * (phases.end - phases.start),
      );
    }
    const heights: number[] = [];
    for (let k: number = 0; k < rows; ++k)
      for (let l: number = 0; l < columns; ++l) {
        if (k < 3 || l < 3 || k >= rows - 3 || l >= columns - 3) {
          heights.push(0);
          continue;
        }
        let h: number = 0;
        for (let a: number = -1; a <= 1; ++a)
          for (let b: number = -1; b <= 1; ++b)
            h += weights[a + 1]! * weights[b + 1]! * at(k + a, l + b);
        heights.push(h * neckDeltaMm);
      }
    return {
      name,
      stations,
      phases,
      axis: [tangent[0], tangent[1], tangent[2]],
      rows,
      columns,
      heights,
    };
  }

  return [
    buildNet("trunk.neck.front", { start: -to, end: to }),
    buildNet("trunk.neck.back", { start: from, end: 2 * Math.PI - from }),
  ];
}
