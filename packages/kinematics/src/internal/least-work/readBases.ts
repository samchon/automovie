import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingPace,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IBaseKey } from "./IBaseKey";
import type { IBaseUse } from "./IBaseUse";
import type { IBodyBases } from "./IBodyBases";
import type { IMovingPlace } from "./IMovingPlace";
import type { IRootAxes } from "./IRootAxes";
import { divideValue } from "./divideValue";
import { leastWorkFinding } from "./leastWorkFinding";
import { orderKeys } from "./orderKeys";
import { statementInterval } from "./statementInterval";

type IPace = AutoMovieResolvedNumbers<IAutoMovieStagingPace>;

/** A frame in which places stay as they are stated. */
const UNMOVED: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() };

/**
 * Sort all that the bases of one body state by coordinate, with the seconds of the keys.
 *
 * The moments and coordinates of a statement stand in the order of its fields: both ends
 * of its interval, then its keys, then those of its root, then the one at which it has taken
 * over. A key whose moment never comes is no key. A value of a share goes to its parts, and so do the limits of its pace.
 *
 * @param axes Those in which the root of the body is laid.
 */
export function readBases(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  body: number,
  axes: IRootAxes,
): IAutoMovieStagingResult<IBodyBases> {
  const errors: ReturnType<typeof leastWorkFinding>[] = [];
  const refuse = (finding: Parameters<typeof leastWorkFinding>[1]): void => {
    errors.push(leastWorkFinding("AutoMovieKinematicsBaseLaying.lay", finding));
  };
  const { rig } = staging.bodies[body]!;
  const coordinates: IBaseUse[][] = rig.coordinates.map((): IBaseUse[] => []);
  const place: IBaseUse[] = [];
  const attitude: IBaseUse[] = [];
  for (const one of staging.statements) {
    const { statement } = one;
    if (statement.type !== "base" || one.bodies[0] !== body) continue;
    const interval: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
    if (interval === null) continue;
    const name: string = one.address.path.join("/");
    const over: number | undefined = typeof statement.ramp === "object" ? schedule.seconds[one.moments.at(-1)!]! : undefined;
    // What has not taken over by its end takes over all the time.
    const ramp: number = typeof statement.ramp === "number" ? statement.ramp
      : over === undefined ? 0 : (over < interval.end ? over : interval.end) - interval.start;
    const add = (uses: IBaseUse[], keys: readonly IBaseKey[], pace: IPace, frame: IMovingPlace | null): void => {
      if (keys.length === 0) return;
      const ordered: readonly IBaseKey[] | number = orderKeys(keys);
      if (typeof ordered !== "number") uses.push({ name, interval, ramp, pace, keys: ordered, in: frame });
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
    // Keys of each coordinate and its part of the values that are stated for it.
    const named = new Map<number, { readonly keys: IBaseKey[]; share: number }>();
    let next: number = 0;
    for (const [index, key] of statement.keys.entries())
      for (const { value, rate } of key.values) {
        const use = one.coordinates[next++]!;
        if (Number.isNaN(seconds[index]!)) continue;
        const divided = divideValue(rig, use, value, rate ?? null);
        if (typeof divided === "string") {
          refuse({
            kind: "unsupported",
            value,
            expected: "A share with stated parts, or a comfort for each of its coordinates",
            reason: `${name} states one value for several coordinates. ${divided}`,
            fix: "State the parts of the share or every comfort in the rig, or name its coordinates one by one.",
          });
          continue;
        }
        for (const [part, coordinate] of use.coordinates.entries()) {
          const share: number = use.coordinates.length === 1 ? 1 : (use.shares?.[part] ?? 1 / use.coordinates.length);
          const list = named.get(coordinate) ?? { keys: [], share };
          list.keys.push({
            second: seconds[index]!,
            value: [divided.values[part]!],
            rate: divided.rates === null ? null : [divided.rates[part]!],
          });
          list.share = Math.max(list.share, share);
          named.set(coordinate, list);
        }
      }
    for (const [coordinate, { keys, share }] of named) add(coordinates[coordinate]!, keys, sharePace(statement.pace, share), null);

    if (statement.root === undefined) continue;
    const frame: IAutoMovieRigidTransform | IMovingPlace | string = axes.frameOf(statement.root.in === undefined ? null : one.frames[0]!);
    if (typeof frame === "string") {
      refuse({
        kind: "unsupported",
        value: name,
        expected: "Places of the root in a frame that has a place",
        reason: `${name} states the root of ${staging.bodies[body]!.id} in a frame that nobody can place. ${frame}`,
        fix: "State the root in the world or in a frame of a body with a start.",
      });
      continue;
    }
    const moving: IMovingPlace | null = "read" in frame ? frame : null;
    const inAxes = AutoMovieGeometryRigidTransform.prepareCompose("read" in frame ? UNMOVED : frame);
    const turns: IBaseKey[] = [];
    const places: IBaseKey[] = [];
    for (const [index, key] of statement.root.keys.entries()) {
      const second: number = seconds[statement.keys.length + index]!;
      if (Number.isNaN(second)) continue;
      const { position, rotation } = inAxes(key.place);
      places.push({ second, value: [position.x, position.y, position.z], rate: null });
      const turn: number[] = [rotation.x, rotation.y, rotation.z, rotation.w];
      const before: readonly number[] = turns.at(-1)?.value ?? turn;
      const side: number = turn.reduce((sum: number, part: number, c: number): number => sum + part * before[c]!, 0) < 0 ? -1 : 1;
      turns.push({ second, value: turn.map((part: number): number => side * part), rate: null });
    }
    add(place, places, statement.pace, moving);
    add(attitude, turns, statement.pace, moving);
  }
  if (errors.length > 0) return { success: false, value: null, errors };
  const rising = (uses: readonly IBaseUse[]): readonly IBaseUse[] =>
    [...uses].sort((a: IBaseUse, b: IBaseUse): number => a.interval.start - b.interval.start);
  return { success: true, value: { coordinates: coordinates.map(rising), place: rising(place), attitude: rising(attitude) } };
}

/** Give a coordinate its part of the limits that a fastest pace states for the whole. */
function sharePace(pace: IPace, share: number): IPace {
  if (pace.type !== "fastest" || share === 1) return pace;
  const { speed, acceleration, braking, jerk } = pace;
  return {
    type: "fastest",
    ...(speed === undefined ? {} : { speed: share * speed }),
    ...(acceleration === undefined ? {} : { acceleration: share * acceleration }),
    ...(braking === undefined ? {} : { braking: share * braking }),
    ...(jerk === undefined ? {} : { jerk: share * jerk }),
  };
}
