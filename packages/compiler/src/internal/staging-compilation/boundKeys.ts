import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsPathTiming } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { IPasses } from "./IPasses";
import { coordinateLimits } from "./coordinateLimits";
import { limitTrack } from "./limitTrack";
import { listKeys } from "./listKeys";
import { placeFinding } from "./placeFinding";
import { sharePace } from "./sharePace";
import { unitOf } from "./unitOf";

/**
 * Bound the time between keys that are to follow each other as fast as the limits allow.
 *
 * The way of a coordinate from key to key is a straight one, so its least time is known
 * before any moment has a second. Of all coordinates between two keys the slowest one counts.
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
    for (const key of listKeys(resolved))
      rows.set(key.use.coordinates.join(), [...(rows.get(key.use.coordinates.join()) ?? []), key]);
    for (const row of rows.values())
      for (const [index, key] of row.slice(1).entries()) {
        const before = row[index]!;
        const { use } = key;
        for (const [part, coordinate] of use.coordinates.entries()) {
          const share: number | undefined = use.coordinates.length === 1
            ? 1
            : use.shares?.[part];
          if (share === undefined) continue;
          const way: number = share * (key.value - before.value);
          const { id, rig } = staging.bodies[use.body]!;
          const pace = sharePace(statement.pace, use, coordinate);
          const along: readonly AutoMovieKinematicsPathTiming.ITrack[] = tracksOf(
            id,
            rig,
            coordinate,
            Math.abs(way),
          );
          const isBounded: boolean =
            (pace.type === "fastest" &&
              pace.acceleration !== undefined) ||
              along.some((
              { acceleration },
            ) => acceleration !== null);
          const [start, end] = [before, key].map(({ rate }) => (way === 0
            ? 0
            : (share * (rate ?? 0)) / way)) as [number, number];
          // A key that leads back is told where the way is laid.
          if (way === 0 || !isBounded || end < 0) continue;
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
          const { least, limited } = timed.value;
          const name: string = `${before.moment}/${key.moment}`;
          if (least <= (slowest.get(name)?.bound.least ?? 0)) continue;
          const limit: IAutoMovieStagingOpponentLimit | null = limited[0] === undefined
            ? null
            : along[limited[0].track]!.limit;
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
    bounds.push(...slowest.values());
  }
  return bounds;
}

/** A coordinate that goes straight over its way, once without a limit and once for each limit. */
function tracksOf(
  body: string,
  rig: IAutoMovieResolvedRig,
  coordinate: number,
  way: number,
): readonly AutoMovieKinematicsPathTiming.ITrack[] {
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, way, 0, 0),
  };
  const { speed, acceleration } = coordinateLimits(body, rig, coordinate);
  return [
    limitTrack(curve, {}, null),
    ...(speed === null ? [] : [limitTrack(curve, { speed: speed.limit.value }, speed)]),
    ...(acceleration === null
      ? []
      : [limitTrack(curve, { acceleration: acceleration.limit.value, braking: acceleration.limit.value }, acceleration)]),
  ];
}
