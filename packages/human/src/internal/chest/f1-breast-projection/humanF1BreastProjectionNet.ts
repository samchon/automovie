import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_F1_BREAST_PROJECTION_MARGIN } from "./HUMAN_F1_BREAST_PROJECTION_MARGIN";
import { HUMAN_F1_BREAST_PROJECTION_NET_MM } from "./HUMAN_F1_BREAST_PROJECTION_NET_MM";
import { HUMAN_F1_BREAST_PROJECTION_NET_RAD } from "./HUMAN_F1_BREAST_PROJECTION_NET_RAD";

/**
 * A relief net over the loop's window grown by the margin and three controls, each control the cubic quasi-interpolant of the field
 * at its Greville point and its neighbours, `(-f(k - 1) + 8 f(k) - f(k + 1)) / 6`, the three outer rings zero.
 */
export function humanF1BreastProjectionNet(
  name: string,
  loop: IAutoMovieConstructionPortLoop,
  field: (s: number, t: number) => number,
  margin: number = HUMAN_F1_BREAST_PROJECTION_MARGIN,
  floor: number = -Infinity,
): IAutoMovieLoftRelief {
  const most: number = Math.max(...(loop.shape ?? [1])) * (1 + margin);
  const s0: number = loop.centre.station * 1000;
  const t0: number = loop.centre.phase;
  const ds: number = loop.semi.stationMetres * 1000 * most;
  const dt: number = loop.semi.phaseRadians * most;
  const stations: IAutoMovieLoftRelief.IRange = {
    start: Math.max(floor, s0 - ds - 3 * HUMAN_F1_BREAST_PROJECTION_NET_MM),
    end: s0 + ds + 3 * HUMAN_F1_BREAST_PROJECTION_NET_MM,
  };
  const phases: IAutoMovieLoftRelief.IRange = {
    start: t0 - dt - 3 * HUMAN_F1_BREAST_PROJECTION_NET_RAD,
    end: t0 + dt + 3 * HUMAN_F1_BREAST_PROJECTION_NET_RAD,
  };
  const rows: number =
    Math.ceil((stations.end - stations.start) / HUMAN_F1_BREAST_PROJECTION_NET_MM) + 3;
  const columns: number =
    Math.ceil((phases.end - phases.start) / HUMAN_F1_BREAST_PROJECTION_NET_RAD) + 3;
  function at(k: number, l: number): number {
    return field(
      stations.start +
        ((k - 1) / (rows - 3)) * (stations.end - stations.start),
      phases.start + ((l - 1) / (columns - 3)) * (phases.end - phases.start),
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
      for (let i: number = -1; i <= 1; ++i)
        for (let j: number = -1; j <= 1; ++j)
          h += weights[i + 1]! * weights[j + 1]! * at(k + i, l + j);
      heights.push(h);
    }
  return { name, stations, phases, axis: [1, 0, 0], rows, columns, heights };
}
