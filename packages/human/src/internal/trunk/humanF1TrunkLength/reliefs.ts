import type { IAutoMovieHumanF1Placement, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";

import { TANGENT } from "./TANGENT";
import { SUPRASTERNALE } from "./SUPRASTERNALE";
import { NECK } from "./NECK";
import { neckMove } from "./neckMove";
import type { IReading } from "./IReading";
import { reading } from "./reading";

export function reliefs(
  frames: IAutoMovieHumanF1Placement.IFrames,
): IAutoMovieLoftRelief[] {
  if (frames === AutoMovieHumanF1Placement.REFERENCE) return [];
  const read: IReading = reading(frames);
  if (read.neck === 0) return [];
  return unitNets().map(
    (net: IAutoMovieLoftRelief): IAutoMovieLoftRelief => ({
      ...net,
      axis: [read.tangent[0], read.tangent[1], read.tangent[2]],
      heights: net.heights.map((h: number): number => h * read.neck),
    }),
  );
}

/*
 * The neck's top at a phase, mm of station (`NECK`).
 */
function top(t: number): number {
  const a: number = Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
  const [from, to]: readonly [number, number] = NECK.flat;
  if (a <= from)
    return NECK.front + (NECK.side - NECK.front) * smoothstep(a / from);
  if (a <= to) return NECK.side;
  return (
    NECK.side +
    (NECK.back - NECK.side) * smoothstep((a - to) / (Math.PI - to))
  );
}

/*
 * The quintic smoothstep on [0, 1].
 */
function smoothstep(x: number): number {
  return x * x * x * (10 + x * (-15 + 6 * x));
}

/*
 * The neck's relief height per millimetre of its change at an f1 station and phase: the ramp that ends at this phase's top, read as the
 * level ramp at the station scaled about suprasternale, less the level ramp itself. Zero below suprasternale, above the top
 * and wherever the top is the side's.
 */
function correction(s: number, t: number): number {
  const scaled: number =
    SUPRASTERNALE +
    ((s - SUPRASTERNALE) * (NECK.side - SUPRASTERNALE)) /
      (top(t) - SUPRASTERNALE);
  return neckMove(scaled)[0] - neckMove(s)[0];
}

/** Control spacing of the neck's nets along the station, mm. */
const NET_MM: number = 4;

/** Control spacing of the neck's nets along the phase, radians: 5 degrees. */
const NET_RAD: number = (5 * Math.PI) / 180;

/*
 * The neck's two nets per millimetre of change, built once. Each control is the cubic quasi-interpolant of the correction at its
 * Greville point and its neighbours in each direction, `(-f(k - 1) + 8 f(k) - f(k + 1)) / 6`, which reproduces any cubic, and the three
 * outer rings are zero (`IAutoMovieLoftRelief`). The windows reach past where the correction vanishes by three controls.
 */
function unitNets(): IAutoMovieLoftRelief[] {
  const stations: IAutoMovieLoftRelief.IRange = {
    start: SUPRASTERNALE - 3 * NET_MM,
    end: NECK.back + 3 * NET_MM,
  };
  const [from, to]: readonly [number, number] = NECK.flat;
  function net(
    name: string,
    phases: IAutoMovieLoftRelief.IRange,
  ): IAutoMovieLoftRelief {
    const rows: number =
      Math.ceil((stations.end - stations.start) / NET_MM) + 3;
    const columns: number =
      Math.ceil((phases.end - phases.start) / NET_RAD) + 3;
    function at(k: number, l: number): number {
      return correction(
        stations.start +
          ((k - 1) / (rows - 3)) * (stations.end - stations.start),
        phases.start +
          ((l - 1) / (columns - 3)) * (phases.end - phases.start),
      );
    }
    const weights: readonly number[] = [-1 / 6, 8 / 6, -1 / 6];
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
        heights.push(h);
      }
    return {
      name,
      stations,
      phases,
      axis: [TANGENT[0], TANGENT[1], TANGENT[2]],
      rows,
      columns,
      heights,
    };
  }
  return [
    net("trunk.neck.front", { start: -to, end: to }),
    net("trunk.neck.back", { start: from, end: 2 * Math.PI - from }),
  ];
}
