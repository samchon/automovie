import {
  AutoMovieEngineBoneNames,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAuditJointPoints } from "./IHumanAuditJointPoints";
import { readHumanAuditDisplacementLength } from "./readHumanAuditDisplacementLength";

/** Follow a joint's departure only while a smooth path cannot explain it. */
export function prepareHumanAuditQuarter(
  points: (t: number) => IHumanAuditJointPoints,
  limit: number,
): Quarter {
  return function quarter(
    start: number,
    end: number,
    first: IHumanAuditJointPoints,
    last: IHumanAuditJointPoints,
    level: number,
    parent?: IStepping,
  ): IAutoMovieMotionHumanAuditMeasure {
    let worst: IAutoMovieMotionHumanAuditMeasure = {
      value: 0,
      time: start,
      where: "none",
    };
    if (level === LEVELS) {
      for (let b: number = 0; b < AutoMovieEngineBoneNames.length; ++b) {
        const point: IAutoMovieVector3 | undefined = first[b];
        if (point === undefined) continue;
        const value: number = readHumanAuditDisplacementLength(AutoMovieEngineVector3.subtract(last[b]!, point));
        if (value > worst.value)
          worst = {
            value,
            time: start,
            where: AutoMovieEngineBoneNames[b]!,
          };
      }
      return worst;
    }
    const times: number[] = [0, 1, 2, 3, 4].map(
      (k: number): number => start + ((end - start) * k) / 4,
    );
    const frames: IHumanAuditJointPoints[] = [
      first,
      points(times[1]!),
      points(times[2]!),
      points(times[3]!),
      last,
    ];
    const departures: number[] = [0, 0, 0, 0];
    const stepping: IStepping = [];

    // One joint's four displacements, a component each, written anew for every
    // joint. Only a joint that may step here is read: every joint at the first
    // level, then those that departed over the enclosing interval.
    const dx: number[] = [0, 0, 0, 0];
    const dy: number[] = [0, 0, 0, 0];
    const dz: number[] = [0, 0, 0, 0];
    for (let b: number = 0; b < AutoMovieEngineBoneNames.length; ++b) {
      if ((parent ?? first)[b] === undefined) continue;
      let earlier: IAutoMovieVector3 = frames[0]![b]!;
      for (let k: number = 0; k < 4; k++) {
        const later: IAutoMovieVector3 = frames[k + 1]![b]!;
        dx[k] = later.x - earlier.x;
        dy[k] = later.y - earlier.y;
        dz[k] = later.z - earlier.z;
        earlier = later;
      }

      // The departure from a constant-jerk path, the third difference of the
      // displacements: the residual of the quadratic predictor the grid reads
      // with, zero on a cubic path. A smooth path's falls with the fourth power
      // of the interval, 256-fold a quartering, and a step of `s` in any part
      // leaves at least `s`. A joint is followed while its departure reaches
      // the limit and, below the first level, has not fallen like a smooth
      // path's from the enclosing interval's (the Richardson test).
      const jerk: number = Math.hypot(
        dx[3]! - 3 * dx[2]! + 3 * dx[1]! - dx[0]!,
        dy[3]! - 3 * dy[2]! + 3 * dy[1]! - dy[0]!,
        dz[3]! - 3 * dz[2]! + 3 * dz[1]! - dz[0]!,
      );
      if (jerk < limit) continue;
      if (parent !== undefined && RICHARDSON * jerk <= parent[b]!) continue;
      stepping[b] = jerk;

      // Which part holds the step: each part's departure from the line through
      // the other three, which a step leaves at its own part in full.
      for (let k: number = 0; k < 4; k++) {
        const w: readonly number[] = LINE[k]!;
        departures[k] = Math.max(
          departures[k]!,
          Math.hypot(
            dx[k]! -
              (w[0]! * dx[0]! + w[1]! * dx[1]! + w[2]! * dx[2]! + w[3]! * dx[3]!),
            dy[k]! -
              (w[0]! * dy[0]! + w[1]! * dy[1]! + w[2]! * dy[2]! + w[3]! * dy[3]!),
            dz[k]! -
              (w[0]! * dz[0]! + w[1]! * dz[1]! + w[2]! * dz[2]! + w[3]! * dz[3]!),
          ),
        );
      }
    }
    if (stepping.length === 0) return worst;
    const largest: number = Math.max(...departures);
    for (let k: number = 0; k < 4; k++) {
      if (departures[k]! < limit || departures[k]! < largest / 2) continue;
      const found: IAutoMovieMotionHumanAuditMeasure = quarter(
        times[k]!,
        times[k + 1]!,
        frames[k]!,
        frames[k + 1]!,
        level + 1,
        stepping,
      );
      if (found.value > worst.value) worst = found;
    }
    return worst;
  };
}

/** Joint departures from a constant-jerk quartered path, in metres. */
type IStepping = (number | undefined)[];

/** Least-squares weights predict one displacement from the other three. */
const LINE: readonly (readonly number[])[] = [
  [0, 4 / 3, 1 / 3, -2 / 3],
  [4 / 7, 0, 2 / 7, 1 / 7],
  [1 / 7, 2 / 7, 0, 4 / 7],
  [-2 / 3, 1 / 3, 4 / 3, 0],
];

/** Require less than a sixteen-fold departure decrease after quartering. */
const RICHARDSON: number = 16;

const LEVELS: number = 5;

type Quarter = (
  start: number,
  end: number,
  first: IHumanAuditJointPoints,
  last: IHumanAuditJointPoints,
  level: number,
  parent?: IStepping,
) => IAutoMovieMotionHumanAuditMeasure;
