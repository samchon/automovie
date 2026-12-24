import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IBaseKey } from "./IBaseKey";
import type { IBaseUse } from "./IBaseUse";
import type { IBodyBases } from "./IBodyBases";
import { leastWorkFinding } from "./leastWorkFinding";
import { orderKeys } from "./orderKeys";
import { standingFrame } from "./standingFrame";
import { statementInterval } from "./statementInterval";

/**
 * Sort all that the bases of one body state by coordinate, with the seconds of the keys.
 *
 * The moments and coordinates of a statement stand in the order of its fields: both ends
 * of its interval, then its keys, then those of its root. A key whose moment never comes
 * is no key. A value of a share goes to its parts.
 *
 * @param carried Whether a path or its mass gives the root of the body a way.
 */
export function readBases(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  body: number,
  carried: boolean,
): IAutoMovieStagingResult<IBodyBases> {
  const errors: ReturnType<typeof leastWorkFinding>[] = [];
  const refuse = (finding: Parameters<typeof leastWorkFinding>[1]): void => {
    errors.push(leastWorkFinding("AutoMovieKinematicsBaseLaying.lay", finding));
  };
  const coordinates: IBaseUse[][] = staging.bodies[body]!.rig.coordinates.map((): IBaseUse[] => []);
  const place: IBaseUse[] = [];
  const attitude: IBaseUse[] = [];
  for (const one of staging.statements) {
    const { statement } = one;
    if (statement.type !== "base" || one.bodies[0] !== body) continue;
    const interval: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
    if (interval === null) continue;
    const name: string = one.address.path.join("/");
    const add = (uses: IBaseUse[], keys: readonly IBaseKey[]): void => {
      if (keys.length === 0) return;
      const ordered: readonly IBaseKey[] | number = orderKeys(keys);
      if (typeof ordered !== "number") uses.push({ name, interval, ramp: statement.ramp ?? 0, pace: statement.pace, keys: ordered });
      else
        refuse({
          kind: "conflict",
          value: `${ordered} s`,
          expected: "One value for each coordinate at one second",
          reason: `Two keys of ${name} fall on ${ordered} s with different values.`,
          fix: "Move one of the keys, or leave it out.",
        });
    };

    const seconds: readonly number[] = Array.from(one.moments, (moment: number): number => schedule.seconds[moment] ?? Number.NaN).slice(2);
    const named = new Map<number, IBaseKey[]>();
    let next: number = 0;
    for (const [index, key] of statement.keys.entries())
      for (const { value, rate } of key.values) {
        const use = one.coordinates[next++]!;
        if (Number.isNaN(seconds[index]!)) continue;
        if (use.coordinates.length > 1 && use.shares === null) {
          refuse({
            kind: "unsupported",
            value,
            expected: "A share whose parts are stated",
            reason: `${name} states one value for several coordinates whose parts comfort decides, and a base is laid without a solve.`,
            fix: "State the parts of the share in the rig, or name its coordinates one by one.",
          });
          continue;
        }
        for (const [part, coordinate] of use.coordinates.entries()) {
          const share: number = use.shares?.[part] ?? 1;
          const list: IBaseKey[] = named.get(coordinate) ?? [];
          list.push({ second: seconds[index]!, value: [share * value], rate: rate === undefined ? null : [share * rate] });
          named.set(coordinate, list);
        }
      }
    for (const [coordinate, keys] of named) add(coordinates[coordinate]!, keys);

    if (statement.root === undefined) continue;
    const frame: IAutoMovieRigidTransform | null = rootFrame(staging, body, statement.root.in === undefined ? null : one.frames[0]!);
    if (frame === null || (carried && statement.root.in === undefined)) {
      refuse({
        kind: "unsupported",
        value: name,
        expected: "Places of the root in a frame that stands still",
        reason: `${name} states the root of ${staging.bodies[body]!.id} in a frame that moves or that is not known, and such places are not carried along yet.`,
        fix: "State the root in the world or in a body that is fixed.",
      });
      continue;
    }
    const inWorld = AutoMovieGeometryRigidTransform.prepareCompose(frame);
    const turns: IBaseKey[] = [];
    const places: IBaseKey[] = [];
    for (const [index, key] of statement.root.keys.entries()) {
      const second: number = seconds[statement.keys.length + index]!;
      if (Number.isNaN(second)) continue;
      const { position, rotation } = inWorld(key.place);
      places.push({ second, value: [position.x, position.y, position.z], rate: null });
      const turn: number[] = [rotation.x, rotation.y, rotation.z, rotation.w];
      const before: readonly number[] = turns.at(-1)?.value ?? turn;
      const side: number = turn.reduce((sum: number, part: number, c: number): number => sum + part * before[c]!, 0) < 0 ? -1 : 1;
      turns.push({ second, value: turn.map((part: number): number => side * part), rate: null });
    }
    add(place, places);
    add(attitude, turns);
  }
  if (errors.length > 0) return { success: false, value: null, errors };
  const rising = (uses: readonly IBaseUse[]): readonly IBaseUse[] =>
    [...uses].sort((a: IBaseUse, b: IBaseUse): number => a.interval.start - b.interval.start);
  return { success: true, value: { coordinates: coordinates.map(rising), place: rising(place), attitude: rising(attitude) } };
}

/** The frame in which a base states its root: the one that it names, else the root's at the begin. */
function rootFrame(
  staging: IAutoMovieResolvedStaging,
  body: number,
  named: IAutoMovieResolvedStaging["statements"][number]["frames"][number] | null,
): IAutoMovieRigidTransform | null {
  if (named !== null) return standingFrame(staging, named);
  const { start } = staging.bodies[body]!;
  const parent: IAutoMovieRigidTransform | null = start === null ? null : standingFrame(staging, start.in);
  return start === null || parent === null ? null : AutoMovieGeometryRigidTransform.prepareCompose(parent)(start.place);
}
