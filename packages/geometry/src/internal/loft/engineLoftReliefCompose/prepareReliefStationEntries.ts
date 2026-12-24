import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import * as AutoMovieGeometryLoftReliefOperations from "../../../operations/AutoMovieGeometryLoftReliefOperations";
import type { IPreparedReliefStationEntry } from "./IPreparedReliefStationEntry";

const width = AutoMovieGeometryLoftReliefOperations.width;

const EMPTY: readonly number[] = Object.freeze([]);

/** Capture the station coordinate and optional bearing before phase sampling. */
export function prepareReliefStationEntries(
  reliefs: readonly IAutoMovieLoftRelief[],
  s: number,
): (IPreparedReliefStationEntry | IAutoMovieLoftRelief)[] {
  const active: (IPreparedReliefStationEntry | IAutoMovieLoftRelief)[] = [];
  for (let i: number = 0; i < reliefs.length; ++i) {
    const relief: IAutoMovieLoftRelief = reliefs[i]!;
    const stations: IAutoMovieLoftRelief["stations"] = relief.stations;
    const s0: number = stations.start;
    const s1: number = stations.end;
    if (s <= s0 || s >= s1) continue;
    if (relief.shift !== undefined) {
      active.push(relief);
      continue;
    }
    const phaseStart: number = relief.phases.start;
    const span: number = width(relief);
    const phaseCenter: number = phaseStart + span / 2;
    const rows: number = relief.rows;
    const su: number = (rows - 3) / (s1 - s0);
    const sv: number = (relief.columns - 3) / span;
    const coordinate: number = ((s - s0) / (s1 - s0)) * (rows - 3);
    let bearingCross: AutoMovieVector3Tuple | undefined;
    const declared: IAutoMovieLoftRelief.IBearing | undefined = relief.bearing;
    if (declared !== undefined && relief.turn !== undefined) {
      const size: number = rows * relief.columns;
      if (
        declared.turn.length === size &&
        (declared.tilt === undefined || declared.tilt.length === size)
      ) {
        const a: AutoMovieVector3Tuple = relief.axis;
        const b: AutoMovieVector3Tuple = relief.turn;
        bearingCross = [
          a[1] * b[2] - a[2] * b[1],
          a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0],
        ];
      }
    }
    active.push({
      relief,
      phaseStart,
      span,
      phaseCenter,
      su,
      sv,
      rows,
      coordinate,
      iu: -1,
      wu: EMPTY,
      du: EMPTY,
      eu: EMPTY,
      bearingCross,
    });
  }
  return active;
}
