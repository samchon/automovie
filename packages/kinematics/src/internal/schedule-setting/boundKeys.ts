import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsKeyPassing } from "../../services/AutoMovieKinematicsKeyPassing";
import { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { placeFinding } from "../finding-placing/placeFinding";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { listKeys } from "../joint-keeping/listKeys";
import { sharePace } from "../joint-keeping/sharePace";
import type { IPasses } from "../leg-solving/IPasses";
import { unitOf } from "../staging-opening/unitOf";
import { limitTrack } from "../way-playing/limitTrack";
import type { IAskedDuration } from "./IAskedDuration";

/**
 * Bound the time between keys that are to follow each other as fast as the limits allow.
 *
 * The way of a coordinate from key to key is a straight one, so its least time is known
 * before any moment has a second. It goes through a key without a stated rate and rests only
 * where it turns back and at its ends, by the same rates with which its way is laid later.
 * Of all coordinates between two keys the slowest one counts.
 * One whose part of a shared value the solve decides, and one without a greatest
 * acceleration, gives no bound. Neither does one whose least time cannot be found, and that is told.
 */
export function boundKeys(
  passes: Pick<IPasses, "timeWay" | "tell">,
  staging: IAutoMovieResolvedStaging,
): readonly IAskedDuration[] {
  const bounds: IAskedDuration[] = [];
  for (const [number, resolved] of staging.statements.entries()) {
    const { statement, address }: IAutoMovieResolvedStatement = resolved;
    if (statement.type !== "keys" || statement.pace.type !== "fastest")
      continue;
    const slowest: Map<string, IAskedDuration> = new Map();
    const rows: Map<string, ReturnType<typeof listKeys>[number][]> = new Map();
    for (const key of listKeys(resolved)) {
      const group: string = key.use.coordinates.join();
      let list = rows.get(group);
      if (list === undefined) {
        list = [];
        rows.set(group, list);
      }
      list.push(key);
    }
    for (const listed of rows.values()) {
      const row: typeof listed = AutoMovieKinematicsMomentTimes.order({
        moments: staging.moments,
        durations: staging.durations,
        listed: listed.map(({ moment }) => moment),
      }).map((place) => listed[place]!);
      const { use } = row[0]!;
      const { id, rig } = staging.bodies[use.body]!;
      for (const [part, coordinate] of use.coordinates.entries()) {
        const share: number | undefined = use.coordinates.length === 1
          ? 1
          : use.shares?.[part];
        if (share === undefined) continue;
        const pace = sharePace(statement.pace, use, coordinate);
        const own = coordinateLimits(id, rig, coordinate);
        const ways: readonly number[] = row.slice(1).map(
          (key, index) => share * (key.value - row[index]!.value),
        );
        const rates: readonly number[] = AutoMovieKinematicsKeyPassing.rates({
          ways,
          seconds: null,
          stated: row.map(({ rate }) => (rate === null ? null : share * rate)),
          ...limitsOf(own, pace),
          tolerance: staging.staging.tolerance.time,
        });
        const isBounded: boolean =
          (pace.type === "fastest" && pace.acceleration !== undefined) ||
          own.acceleration !== null;
        for (const [index, key] of row.slice(1).entries()) {
          const before = row[index]!;
          const way: number = ways[index]!;
          if (way === 0 || !isBounded) continue;
          const start: number = rates[index]! / way;
          const end: number = rates[index + 1]! / way;
          // A key that leads back is told where the way is laid.
          if (end < 0) continue;
          const direct = straightFastest(
            Math.abs(way),
            Math.max(0, start),
            end,
            pace,
            own,
          );
          let least: number;
          let limit: IAutoMovieStagingOpponentLimit | null;
          if (direct !== null) {
            ({ least, limit } = direct);
          } else {
            const along: readonly AutoMovieKinematicsPathTiming.ITrack[] = tracksOf(
              own,
              Math.abs(way),
            );
            const timed: IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming, AutoMovieKinematicsPathTiming.ITiming | null> = passes.timeWay(
              `${unitOf(staging, number)}/${key.moment}/${coordinate}`,
              {
                along,
                pace,
                start: Math.max(0, start),
                end,
                duration: null,
                marks: [],
                rests: [],
                tolerance: staging.staging.tolerance.time,
                angle: staging.staging.tolerance.angle,
              },
            );
            if (!timed.success) {
              timed.errors.forEach((error) =>
                passes.tell(placeFinding(staging, number, error)),
              );
              continue;
            }
            least = timed.value.least;
            limit = timed.value.tight === null
              ? null
              : along[timed.value.tight.track]!.limit;
          }
          const name: string = `${before.moment}/${key.moment}`;
          if (least <= (slowest.get(name)?.bound.least ?? 0)) continue;
          slowest.set(name, {
            statement: number,
            bound: {
              from: before.moment,
              to: key.moment,
              least,
              most: Infinity,
              prefers: null,
              statement: limit === null ? address : null,
              limit,
            },
          });
        }
      }
    }
    bounds.push(...slowest.values());
  }
  return bounds;
}

/** Exact minimum time and tight limit for a 1D straight bang-coast-bang segment, or `null` when jerk or infeasibility requires `timeWay`. */
function straightFastest(
  distance: number,
  start: number,
  end: number,
  pace: ReturnType<typeof sharePace>,
  own: ReturnType<typeof coordinateLimits>,
): { readonly least: number; readonly limit: IAutoMovieStagingOpponentLimit | null } | null {
  if (pace.type !== "fastest" || pace.jerk !== undefined) return null;
  const vPace: number = pace.speed ?? Infinity;
  const vRig: number = own.speed?.limit.value ?? Infinity;
  const vMax: number = Math.min(vPace, vRig);
  const aPace: number = pace.acceleration ?? Infinity;
  const bPace: number = pace.braking ?? pace.acceleration ?? Infinity;
  const aRig: number = own.acceleration?.limit.value ?? Infinity;
  const aMax: number = Math.min(aPace, aRig);
  const bMax: number = Math.min(bPace, aRig);
  if (aMax <= 0 || aMax === Infinity || bMax <= 0 || bMax === Infinity || vMax <= 0)
    return null;
  const v0: number = start * distance;
  const v1: number = end * distance;
  const eps: number = 16 * Number.EPSILON;
  if (v0 > vMax * (1 + eps) || v1 > vMax * (1 + eps)) return null;
  const c0: number = Math.min(v0, vMax);
  const c1: number = Math.min(v1, vMax);
  const minDistance: number =
    c1 > c0
      ? (c1 * c1 - c0 * c0) / (2 * aMax)
      : (c0 * c0 - c1 * c1) / (2 * bMax);
  if (minDistance > distance * (1 + eps)) return null;
  const vPeak: number = Math.max(
    c0,
    c1,
    Math.sqrt(
      (2 * distance * aMax * bMax + bMax * c0 * c0 + aMax * c1 * c1) /
        (aMax + bMax),
    ),
  );
  if (vMax < Infinity && vPeak > vMax) {
    const tAccel: number = (vMax - c0) / aMax;
    const tBrake: number = (vMax - c1) / bMax;
    const cruise: number =
      distance -
      (vMax * vMax - c0 * c0) / (2 * aMax) -
      (vMax * vMax - c1 * c1) / (2 * bMax);
    return {
      least: tAccel + tBrake + Math.max(0, cruise) / vMax,
      limit: vRig < vPace ? own.speed : null,
    };
  }
  const accelTight: boolean = vPeak > c0 && aRig < aPace;
  const brakeTight: boolean = vPeak > c1 && aRig < bPace;
  return {
    least: (vPeak - c0) / aMax + (vPeak - c1) / bMax,
    limit: accelTight || brakeTight ? own.acceleration : null,
  };
}

/** The lesser of what a pace allows a coordinate and what its rig does. */
function limitsOf(
  own: ReturnType<typeof coordinateLimits>,
  pace: ReturnType<typeof sharePace>,
): Pick<AutoMovieKinematicsKeyPassing.IProps, "speed" | "acceleration" | "braking" | "jerk"> {
  const stated = pace.type === "fastest" ? pace : null;
  const least = (
    value: number | undefined,
    limit: IAutoMovieStagingOpponentLimit | null,
  ): number | null => {
    const all: readonly number[] = [
      ...(value === undefined ? [] : [value]),
      ...(limit === null ? [] : [limit.limit.value]),
    ];
    return all.length === 0 ? null : Math.min(...all);
  };
  return {
    speed: least(stated?.speed, own.speed),
    acceleration: least(stated?.acceleration, own.acceleration),
    braking: least(stated?.braking ?? stated?.acceleration, own.acceleration),
    jerk: stated?.jerk ?? null,
  };
}

/** A coordinate that goes straight over its way, once without a limit and once for each limit. */
function tracksOf(
  { speed, acceleration }: ReturnType<typeof coordinateLimits>,
  way: number,
): readonly AutoMovieKinematicsPathTiming.ITrack[] {
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, way, 0, 0),
  };
  return [
    limitTrack(curve, {}, null),
    ...(speed === null ? [] : [limitTrack(curve, { speed: speed.limit.value }, speed)]),
    ...(acceleration === null
      ? []
      : [limitTrack(curve, { acceleration: acceleration.limit.value, braking: acceleration.limit.value }, acceleration)]),
  ];
}
