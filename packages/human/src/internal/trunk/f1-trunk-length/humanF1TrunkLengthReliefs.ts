import type {
  IAutoMovieHumanF1Placement,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_F1_PLACEMENT_REFERENCE } from "../../native-body/f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import { HUMAN_F1_TRUNK_LENGTH_NECK } from "./HUMAN_F1_TRUNK_LENGTH_NECK";
import { HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE } from "./HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE";
import { HUMAN_F1_TRUNK_LENGTH_TANGENT } from "./HUMAN_F1_TRUNK_LENGTH_TANGENT";
import type { IHumanF1TrunkLengthReading } from "./IHumanF1TrunkLengthReading";
import { humanF1TrunkLengthNeckMove } from "./humanF1TrunkLengthNeckMove";
import { humanF1TrunkLengthReading } from "./humanF1TrunkLengthReading";

/**
 * The neck's reliefs at a person: one in front and one behind, each a height
 * along the person's trunk path that carries the map's level ramp to the
 * ramp ending at each phase's own top (`NECK`). Empty at f1's neck length.
 *
 * @param frames The person's segment frames, unposed.
 * @returns The reliefs to add to the trunk's.
 */
export function humanF1TrunkLengthReliefs(
  frames: IAutoMovieHumanF1Placement.IFrames,
): IAutoMovieLoftRelief[] {
  if (frames === HUMAN_F1_PLACEMENT_REFERENCE) return [];
  const read: IHumanF1TrunkLengthReading = humanF1TrunkLengthReading(frames);
  if (read.neck === 0) return [];
  return unitNets().map(
    (net: IAutoMovieLoftRelief): IAutoMovieLoftRelief => ({
      ...net,
      axis: [read.tangent[0], read.tangent[1], read.tangent[2]],
      heights: net.heights.map((h: number): number => h * read.neck),
    }),
  );
}

/**
 * The neck's top at a phase, mm of station (`NECK`).
 */
function top(t: number): number {
  const a: number = Math.abs(Math.atan2(Math.sin(t), Math.cos(t)));
  const [from, to]: readonly [number, number] = HUMAN_F1_TRUNK_LENGTH_NECK.flat;
  if (a <= from)
    return HUMAN_F1_TRUNK_LENGTH_NECK.front + (HUMAN_F1_TRUNK_LENGTH_NECK.side - HUMAN_F1_TRUNK_LENGTH_NECK.front) * smoothstep(a / from);
  if (a <= to) return HUMAN_F1_TRUNK_LENGTH_NECK.side;
  return (
    HUMAN_F1_TRUNK_LENGTH_NECK.side +
    (HUMAN_F1_TRUNK_LENGTH_NECK.back - HUMAN_F1_TRUNK_LENGTH_NECK.side) * smoothstep((a - to) / (Math.PI - to))
  );
}

/**
 * The quintic smoothstep on [0, 1].
 */
function smoothstep(x: number): number {
  return x * x * x * (10 + x * (-15 + 6 * x));
}

/**
 * The neck's relief height per millimetre of its change at an f1 station and phase: the ramp that ends at this phase's top, read as the
 * level ramp at the station scaled about suprasternale, less the level ramp itself. Zero below suprasternale, above the top
 * and wherever the top is the side's.
 */
function correction(s: number, t: number): number {
  const scaled: number =
    HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE +
    ((s - HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE) * (HUMAN_F1_TRUNK_LENGTH_NECK.side - HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE)) /
      (top(t) - HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE);
  return humanF1TrunkLengthNeckMove(scaled)[0] - humanF1TrunkLengthNeckMove(s)[0];
}

/** Control spacing of the neck's nets along the station, mm. */
const NET_MM: number = 4;

/** Control spacing of the neck's nets along the phase, radians: 5 degrees. */
const NET_RAD: number = (5 * Math.PI) / 180;

/**
 * The neck's two nets per millimetre of change, built once. Each control is the cubic quasi-interpolant of the correction at its
 * Greville point and its neighbours in each direction, `(-f(k - 1) + 8 f(k) - f(k + 1)) / 6`, which reproduces any cubic, and the three
 * outer rings are zero (`IAutoMovieLoftRelief`). The windows reach past where the correction vanishes by three controls.
 */
function unitNets(): IAutoMovieLoftRelief[] {
  const stations: IAutoMovieLoftRelief.IRange = {
    start: HUMAN_F1_TRUNK_LENGTH_SUPRASTERNALE - 3 * NET_MM,
    end: HUMAN_F1_TRUNK_LENGTH_NECK.back + 3 * NET_MM,
  };
  const [from, to]: readonly [number, number] = HUMAN_F1_TRUNK_LENGTH_NECK.flat;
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
      axis: [
        HUMAN_F1_TRUNK_LENGTH_TANGENT[0],
        HUMAN_F1_TRUNK_LENGTH_TANGENT[1],
        HUMAN_F1_TRUNK_LENGTH_TANGENT[2],
      ],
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
