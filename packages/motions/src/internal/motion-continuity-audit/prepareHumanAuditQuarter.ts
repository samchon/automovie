import { AutoMovieCoreBoneNames, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_AUDIT_QUARTER_LEVELS } from "./HUMAN_AUDIT_QUARTER_LEVELS";
import { HUMAN_AUDIT_QUARTER_LINE } from "./HUMAN_AUDIT_QUARTER_LINE";
import { HUMAN_AUDIT_QUARTER_RICHARDSON } from "./HUMAN_AUDIT_QUARTER_RICHARDSON";
import type { HumanAuditQuarter } from "./HumanAuditQuarter";
import type { IHumanAuditJointPoints } from "./IHumanAuditJointPoints";
import type { IHumanAuditQuarterStepping } from "./IHumanAuditQuarterStepping";
import { readHumanAuditDisplacementLength } from "./readHumanAuditDisplacementLength";

/** Follow a joint's departure only while a smooth path cannot explain it. */
export function prepareHumanAuditQuarter(
  points: (t: number) => IHumanAuditJointPoints,
  limit: number,
): HumanAuditQuarter {
  return function quarter(
    start: number,
    end: number,
    first: IHumanAuditJointPoints,
    last: IHumanAuditJointPoints,
    level: number,
    parent?: IHumanAuditQuarterStepping,
  ): IAutoMovieMotionHumanAuditMeasure {
    let worst: IAutoMovieMotionHumanAuditMeasure = {
      value: 0,
      time: start,
      where: "none",
    };
    if (level === HUMAN_AUDIT_QUARTER_LEVELS) {
      for (let b: number = 0; b < AutoMovieCoreBoneNames.length; ++b) {
        const point: IAutoMovieVector3 | undefined = first[b];
        if (point === undefined) continue;
        const value: number = readHumanAuditDisplacementLength(
          AutoMovieCoreVector3.subtract(last[b]!, point),
        );
        if (value > worst.value)
          worst = {
            value,
            time: start,
            where: AutoMovieCoreBoneNames[b]!,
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
    const stepping: IHumanAuditQuarterStepping = [];

    // One joint's four displacements, a component each, written anew for every
    // joint. Only a joint that may step here is read: every joint at the first
    // level, then those that departed over the enclosing interval.
    const dx: number[] = [0, 0, 0, 0];
    const dy: number[] = [0, 0, 0, 0];
    const dz: number[] = [0, 0, 0, 0];
    for (let b: number = 0; b < AutoMovieCoreBoneNames.length; ++b) {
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
      if (
        parent !== undefined &&
        HUMAN_AUDIT_QUARTER_RICHARDSON * jerk <= parent[b]!
      )
        continue;
      stepping[b] = jerk;

      // Which part holds the step: each part's departure from the line through
      // the other three, which a step leaves at its own part in full.
      for (let k: number = 0; k < 4; k++) {
        const w: readonly number[] = HUMAN_AUDIT_QUARTER_LINE[k]!;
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
