import type {
  AutoMovieStagingUnit,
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
import { freedomOf } from "./freedomOf";
import { limitTrack } from "./limitTrack";
import { listKeys } from "./listKeys";
import { sharePace } from "./sharePace";
import { unitOf } from "./unitOf";

/**
 * Bound the time between keys that are to follow each other as fast as the limits allow.
 *
 * The way of a coordinate from key to key is a straight one, so its least time is known
 * before any moment has a second. Of all coordinates between two keys the slowest one counts.
 * One whose part of a shared value the solve decides, and one without a greatest
 * acceleration, gives no bound.
 */
export function boundKeys(
  passes: Pick<IPasses, "timeWay">,
  staging: IAutoMovieResolvedStaging,
): IAutoMovieStagingResult<readonly IAskedDuration[]> {
  const bounds: IAskedDuration[] = [];
  for (const [number, resolved] of staging.statements.entries()) {
    const { statement, address }: IAutoMovieResolvedStatement = resolved;
    if (statement.type !== "keys" || statement.pace.type !== "fastest") continue;
    const slowest: Map<string, IAskedDuration> = new Map();
    const rows: Map<string, ReturnType<typeof listKeys>[number][]> = new Map();
    for (const key of listKeys(resolved)) rows.set(key.use.coordinates.join(), [...(rows.get(key.use.coordinates.join()) ?? []), key]);
    for (const row of rows.values())
      for (const [index, key] of row.slice(1).entries()) {
        const before = row[index]!;
        const { use } = key;
        for (const [part, coordinate] of use.coordinates.entries()) {
          const share: number | undefined = use.coordinates.length === 1 ? 1 : use.shares?.[part];
          if (share === undefined) continue;
          const way: number = share * (key.value - before.value);
          const { id, rig } = staging.bodies[use.body]!;
          const pace = sharePace(statement.pace, use, coordinate);
          const along: readonly AutoMovieKinematicsPathTiming.ITrack[] = tracksOf(id, rig, coordinate, Math.abs(way));
          const isBounded: boolean =
            (pace.type === "fastest" && pace.acceleration !== undefined) || along.some(({ acceleration }) => acceleration !== null);
          const [start, end] = [before, key].map(({ rate }) => (way === 0 ? 0 : (share * (rate ?? 0)) / way)) as [number, number];
          // A key that leads back is refused where the way is laid.
          if (way === 0 || !isBounded || end < 0) continue;
          const timed: IAutoMovieStagingResult<AutoMovieKinematicsPathTiming.ITiming> = passes.timeWay(
            `${unitOf(staging, number)}/${key.moment}/${coordinate}`,
            { along, pace, start: Math.max(0, start), end, duration: null, marks: [], rests: [], tolerance: staging.staging.tolerance.time },
          );
          if (!timed.success) return timed;
          const { least, limited } = timed.value;
          const name: string = `${before.moment}/${key.moment}`;
          if (least <= (slowest.get(name)?.bound.least ?? 0)) continue;
          const limit: IAutoMovieStagingOpponentLimit | null = limited[0] === undefined ? null : along[limited[0].track]!.limit;
          slowest.set(name, {
            statement: number,
            bound: {
              from: before.moment, to: key.moment, least, most: Infinity, prefers: null,
              statement: limit === null ? address : null, limit,
            },
          });
        }
      }
    bounds.push(...slowest.values());
  }
  return { success: true, value: bounds };
}

/** A coordinate that goes straight over its way, once without a limit and once for each limit. */
function tracksOf(
  body: string,
  rig: IAutoMovieResolvedRig,
  coordinate: number,
  way: number,
): readonly AutoMovieKinematicsPathTiming.ITrack[] {
  const curve: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, way, 0, 0) };
  const { of, axis, link, unit } = rig.coordinates[coordinate]!;
  const part: string = axis === null || rig.links[link]!.count === 1 ? of : `${of}.${axis}`;
  const freedom: { readonly speed?: number; readonly acceleration?: number } | undefined =
    freedomOf(rig, coordinate) ?? rig.rig.channels?.find(({ id }) => id === of);
  const limitOf = (field: string, value: number, rate: AutoMovieStagingUnit): IAutoMovieStagingOpponentLimit => ({
    type: "limit", body, part, field, limit: { value, unit: rate },
  });
  const isTurned: boolean = unit === "deg";
  const isLength: boolean = unit === "m";
  return [
    limitTrack(curve, {}, null),
    ...(freedom?.speed === undefined
      ? []
      : [limitTrack(curve, { speed: freedom.speed }, limitOf("speed", freedom.speed, isTurned ? "deg/s" : isLength ? "m/s" : "1"))]),
    ...(freedom?.acceleration === undefined
      ? []
      : [
          limitTrack(
            curve,
            { acceleration: freedom.acceleration, braking: freedom.acceleration },
            limitOf("acceleration", freedom.acceleration, isTurned ? "deg/s2" : isLength ? "m/s2" : "1"),
          ),
        ]),
  ];
}
