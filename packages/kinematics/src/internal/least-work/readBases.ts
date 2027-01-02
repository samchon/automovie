import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingPace,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { fitPhasePose } from "../animator/fitPhasePose";
import type { IBaseKey } from "./IBaseKey";
import type { IBaseUse } from "./IBaseUse";
import type { IBodyBases } from "./IBodyBases";
import type { IMovingPlace } from "./IMovingPlace";
import type { IRootAxes } from "./IRootAxes";
import { divideEvenly } from "./divideEvenly";
import { divideValue } from "./divideValue";
import { orderKeys } from "./orderKeys";
import { statementInterval } from "./statementInterval";

type IPace = AutoMovieResolvedNumbers<IAutoMovieStagingPace>;

/** A frame in which places stay as they are stated. */
const UNMOVED: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * Sort all that the bases of one body state by coordinate, with the seconds of the keys.
 *
 * The moments and coordinates of a statement stand in the order of its fields: both ends
 * of its interval, then its keys, then those of its root, then the one at which it has taken
 * over. A key whose moment never comes is no key. A value of a share goes to its parts, and so do the limits of its pace.
 * What cannot be read as it is stated is told, and all else counts.
 *
 * @param stated Numbers of the statements that give the body a base, rising.
 * @param axes Those in which the root of the body is laid.
 * @param findings What is told is added here.
 */
export function readBases(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  body: number,
  stated: readonly number[],
  axes: IRootAxes | null,
  findings: StagedFinding[],
  wantCoords: ReadonlySet<number> | null = null,
): IBodyBases {
  const tell = (finding: Parameters<typeof stagedFinding>[1]): void => {
    findings.push(stagedFinding("AutoMovieKinematicsBaseLaying.lay", finding));
  };
  const { rig } = staging.bodies[body]!;
  const coordinates: IBaseUse[][] = rig.coordinates.map((): IBaseUse[] => []);
  const place: IBaseUse[] = [];
  const attitude: IBaseUse[] = [];
  for (const order of stated) {
    const one: IAutoMovieResolvedStatement = staging.statements[order]!;
    const { statement } = one;
    if (statement.type !== "base") continue;
    const interval: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    if (interval === null) continue;
    const name: string = one.address.path.join("/");
    const over: number | undefined = typeof statement.ramp === "object"
      ? schedule.seconds[one.moments.at(-1)!]!
      : undefined;
    // What has not taken over by its end takes over all the time.
    const ramp: number = typeof statement.ramp === "number"
      ? statement.ramp
      : over === undefined
        ? 0
        : (over < interval.end ? over : interval.end) - interval.start;
    const add = (
      uses: IBaseUse[],
      keys: readonly IBaseKey[],
      pace: IPace,
      frame: IMovingPlace | null,
    ): void => {
      if (keys.length === 0) return;
      const ordered: readonly IBaseKey[] = orderKeys(keys, (
        second: number,
      ): void =>
        tell({
          kind: "conflict",
          value: `${second} s`,
          expected: "One value for each coordinate at one second",
          reason: `Two keys of ${name} fall on ${second} s with different values, and the first one counts.`,
          fix: "Move one of the keys, or leave it out.",
        }));
      uses.push({
        name,
        order,
        interval,
        yields: false,
        ramp,
        pace,
        keys: ordered,
        in: frame,
      });
    };

    const seconds: readonly number[] = Array.from(one.moments, (
      moment: number,
    ): number => schedule.seconds[moment] ?? Infinity).slice(
      2,
    );
    // Keys of each coordinate and its part of the values that are stated for it.
    if (wantCoords === null || wantCoords.size > 0) {
      const named = new Map<number, { readonly keys: IBaseKey[]; share: number }>();
      let next: number = 0;
      for (const [index, key] of statement.keys.entries())
        for (const { value, rate, incoming } of key.values) {
          const use = one.coordinates[next++]!;
          if (seconds[index] === Infinity) continue;
          if (wantCoords !== null && !use.coordinates.some((c) => wantCoords.has(c))) continue;
          const parted = divideValue(rig, use, value, rate ?? null);
          if (typeof parted === "string")
            tell({
              kind: "unsupported",
              value,
              expected: "A share with stated parts, or a comfort for each of its coordinates",
              reason: `${name} states one value for several coordinates, which take even parts of it. ${parted}`,
              fix: "State the parts of the share or every comfort in the rig, or name its coordinates one by one.",
            });
          const divided = typeof parted === "string"
            ? divideEvenly(rig, use, value, rate ?? null)
            : parted;
          // A comfort can change its active parts across the jump. Divide
          // both sides independently, with the same fallback as above.
          const left = incoming && divideValue(rig, use, incoming.value, incoming.rate);
          const before = typeof left === "string"
            ? divideEvenly(rig, use, incoming!.value, incoming!.rate)
            : left;
          for (const [part, coordinate] of use.coordinates.entries()) {
            if (wantCoords !== null && !wantCoords.has(coordinate)) continue;
            const share: number = use.coordinates.length === 1
              ? 1
              : (use.shares?.[part] ?? 1 / use.coordinates.length);
            const list = named.get(coordinate) ?? { keys: [], share };
            list.keys.push({
              second: seconds[index]!,
              value: [divided.values[part]!],
              rate: divided.rates === null ? null : [divided.rates[part]!],
              ...(before && { incoming: { value: [before.values[part]!], rate: [before.rates![part]!] } }),
            });
            list.share = Math.max(list.share, share);
            named.set(coordinate, list);
          }
        }
      for (const [coordinate, { keys, share }] of named)
        add(coordinates[coordinate]!, keys, sharePace(statement.pace, share), null);
    }

    if (statement.phasePose !== undefined) {
      const keyOffset: number = statement.keys.length + (statement.root?.keys.length ?? 0);
      const phaseKeySeconds: readonly number[] = seconds.slice(
        keyOffset,
        keyOffset + statement.phasePose.keys.length,
      );
      let supportFrame: IAutoMovieRigidTransform | IMovingPlace | null = null;
      if (statement.phasePose.support !== undefined && axes !== null) {
        const supportIdx: number = statement.root?.in !== undefined ? 1 : 0;
        const resolvedSupport: IAutoMovieRigidTransform | IMovingPlace | string = axes.frameOf(
          one.frames[supportIdx]!,
        );
        if (typeof resolvedSupport === "string") {
          tell({
            kind: "unsupported",
            value: name,
            expected: "A phasePose support frame that has a place",
            reason: `${name} states a support frame for ${staging.bodies[body]!.id} that cannot be placed. ${resolvedSupport}`,
            fix: "State the support in the world or in a frame of a body with a start.",
          });
        } else {
          supportFrame = resolvedSupport;
        }
      }
      let incomingRoot: IAutoMovieRigidTransform | undefined;
      if (place.length > 0 && attitude.length > 0) {
        const lastPlace = place.at(-1)!.keys.at(-1);
        const lastAtt = attitude.at(-1)!.keys.at(-1);
        if (lastPlace !== undefined && lastAtt !== undefined) {
          incomingRoot = {
            position: { x: lastPlace.value[0]!, y: lastPlace.value[1]!, z: lastPlace.value[2]! },
            rotation: AutoMovieGeometryQuaternion.normalize({
              x: lastAtt.value[0]!,
              y: lastAtt.value[1]!,
              z: lastAtt.value[2]!,
              w: lastAtt.value[3]!,
            }),
          };
        }
      }
      let incomingValues: Float64Array | undefined;
      for (let c: number = 0; c < coordinates.length; ++c) {
        const lastKey = coordinates[c]!.at(-1)?.keys.at(-1);
        if (lastKey === undefined) continue;
        incomingValues ??= Float64Array.from(
          rig.coordinates,
          (coord, idx) => staging.bodies[body]!.start?.values[idx] ?? coord.rest,
        );
        incomingValues[c] = lastKey.value[0]!;
      }
      const fitted: fitPhasePose.IResult = fitPhasePose({
        staging,
        body,
        order,
        name,
        interval,
        ramp,
        phasePose: statement.phasePose,
        keySeconds: phaseKeySeconds,
        axes,
        supportFrame,
        ...(incomingRoot !== undefined ? { incomingRoot } : {}),
        ...(incomingValues !== undefined ? { incomingValues } : {}),
        findings,
      });
      for (const [coordIdx, use] of fitted.coordinates) {
        if (wantCoords !== null && !wantCoords.has(coordIdx)) continue;
        coordinates[coordIdx]!.push(use);
      }
      if (axes !== null) {
        if (fitted.place !== null) place.push(fitted.place);
        if (fitted.attitude !== null) attitude.push(fitted.attitude);
      }
    }

    if (axes === null || statement.root === undefined) continue;
    const frame: IAutoMovieRigidTransform | IMovingPlace | string = axes.frameOf(
      statement.root.in === undefined ? null : one.frames[0]!,
    );
    if (typeof frame === "string") {
      tell({
        kind: "unsupported",
        value: name,
        expected: "Places of the root in a frame that has a place",
        reason: `${name} states the root of ${staging.bodies[body]!.id} in a frame that nobody can place, so these places are left out. ${frame}`,
        fix: "State the root in the world or in a frame of a body with a start.",
      });
      continue;
    }
    const moving: IMovingPlace | null = "read" in frame ? frame : null;
    const inAxes = AutoMovieGeometryRigidTransform.prepareCompose(
      "read" in frame ? UNMOVED : frame,
    );
    const turns: IBaseKey[] = [];
    const places: IBaseKey[] = [];
    for (const [index, key] of statement.root.keys.entries()) {
      const second: number = seconds[statement.keys.length + index]!;
      if (second === Infinity) continue;
      const { position, rotation } = inAxes(key.place);
      places.push({
        second,
        value: [position.x, position.y, position.z],
        rate: null,
      });
      const turn: number[] = [rotation.x, rotation.y, rotation.z, rotation.w];
      const before: readonly number[] = turns.at(-1)?.value ?? turn;
      const side: number = turn.reduce((
        sum: number,
        part: number,
        c: number,
      ): number => sum + part * before[c]!, 0) < 0
        ? -1
        : 1;
      turns.push({
        second,
        value: turn.map((part: number): number => side * part),
        rate: null,
      });
    }
    add(place, places, statement.pace, moving);
    add(attitude, turns, statement.pace, moving);
  }
  const rising = (uses: readonly IBaseUse[]): readonly IBaseUse[] =>
    [...uses].sort(
      (a: IBaseUse, b: IBaseUse): number => a.interval.start - b.interval.start,
    );
  return {
    coordinates: coordinates.map(rising),
    place: rising(place),
    attitude: rising(attitude),
  };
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
