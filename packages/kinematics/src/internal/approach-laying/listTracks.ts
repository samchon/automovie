import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import type { IPoseState } from "../pose-joining/IPoseState";
import { localizeRoot } from "../pose-joining/localizeRoot";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ICurveTerm } from "./ICurveTerm";
import type { INumberedTarget } from "./INumberedTarget";
import type { ITrack } from "./ITrack";
import type { IUnitStep } from "./IUnitStep";
import { listOverTerms } from "./listOverTerms";
import { placeStep } from "./placeStep";
import { settlePeak } from "./settlePeak";
import { settleTime } from "./settleTime";
import { sumTerms } from "./sumTerms";
import { tellApproach } from "./tellApproach";

const WORLD: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
const REST: Float64Array = new Float64Array(6);

/**
 * The tracks of one body: the place and the attitude of its root, then its coordinates.
 *
 * What of a target contradicts itself or lacks is told, and the nearest that can be laid
 * takes its place.
 *
 * @param from The body at the begin.
 * @param targets Those that hold the body, in the order of their seconds.
 * @param under The curves of the body that still run, or `null`.
 * @param stepOf The step of a peak.
 */
export function listTracks(
  { start, tolerance }: Pick<AutoMovieKinematicsApproachLaying.IProps, "start" | "tolerance">,
  unknown: AutoMovieKinematicsApproachLaying.IUnknown,
  from: IAutoMovieResolvedPose.IBody,
  targets: readonly INumberedTarget[],
  under: IAutoMovieResolvedPieces | null,
  stepOf: (peak: number) => IUnitStep,
  findings: StagedFinding[],
): readonly ITrack[] {
  const bodyOf = (
    pose: IAutoMovieResolvedPose,
  ): IAutoMovieResolvedPose.IBody | null => pose.bodies.find((
    one,
  ) => one.body === unknown.body) ??
    null;
  const poses: readonly IAutoMovieResolvedPose.IBody[] = [
    from,
    ...targets.map((target) => bodyOf(target.pose)!),
  ];
  const passed = targets.map(({ through, number, second }) =>
    through.flatMap((one) => {
      const body: IAutoMovieResolvedPose.IBody | null = bodyOf(one.pose);
      if (body !== null) return [{ second: one.second, body }];
      findings.push(
        tellApproach(
          {
            kind: "missing",
            value: unknown.body,
            expected: `Body ${unknown.body} in each pose on the way`,
            reason: `Body ${unknown.body} moves, and the pose at ${one.second} s on the way to the target at ${second} s does not hold it. It passes that second without one.`,
            fix: "Hand on solved poses with all bodies that move.",
          },
          number,
        ),
      );
      return [];
    }),
  );
  const roots = (body: IAutoMovieResolvedPose.IBody): IPoseState => {
    const state: IPoseState = {
      values: new Float64Array(7),
      rates: new Float64Array(7),
    };
    const still = {
      linear: { x: 0, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: 0 },
    };
    localizeRoot(body.root, body.velocity ?? still, WORLD, REST, state);
    return state;
  };

  const build = (
    name: string,
    kind: ITrack["kind"],
    curve: IAutoMovieStagedCurve | null,
    read: (
      body: IAutoMovieResolvedPose.IBody,
    ) => { readonly value: Float64Array; readonly rate: Float64Array | null },
    time: (target: INumberedTarget) => AutoMovieKinematicsApproachLaying.ITime,
    beside: (target: INumberedTarget) => readonly ICurveTerm[],
    unit: number,
  ): ITrack => {
    const begin = read(poses[0]!);
    let over: readonly ICurveTerm[] = curve ? listOverTerms(curve) : [];
    // The numbers of a running attitude are not brought to unit length, so it goes on in its own.
    let value: Float64Array = curve
      ? sumTerms(over, curve.width, start, "right").values
      : begin.value;
    const same: number = kind === "attitude" && begin.value.reduce((
      sum,
      one,
      c,
    ) => sum + one * value[c]!, 0) < 0
      ? -1
      : 1;
    const length: number = kind === "attitude"
      ? Math.sqrt(value.reduce((sum, one) => sum + one * one, 0))
      : 1;
    if (
      begin.value.some(
        (one, c) => Math.abs(same * one - value[c]! / length) > unit,
      )
    ) {
      findings.push(
        tellApproach(
          {
            kind: "conflict",
            value: start,
            expected: `The state of ${name} on the curve that still runs, at ${start} s`,
            reason: `${name} is elsewhere at ${start} s than the curve that shall go on below its movement. It sets off from its state, without that curve.`,
            fix: "Read the begin from this curve.",
          },
          "from",
        ),
      );
      [over, value] = [[], begin.value];
    }
    const list: ITrack.ITarget[] = [];
    let near: Float64Array = value;
    for (const [k, target] of targets.entries()) {
      const { value: met, rate } = read(poses[k + 1]!);
      let through: readonly ITrack.IThrough[] = passed[k]!.map(
        ({ second, body }) => ({ second, value: read(body).value }),
      );
      let sign: number = 1;
      let bows: boolean = false;
      if (kind === "attitude") {
        const cosine = (a: Float64Array, b: Float64Array): number =>
          a.reduce((sum, one, c) => sum + one * b[c]!, 0) /
            Math.sqrt(a.reduce((
            sum,
            one,
          ) => sum + one * one, 0));
        // A way through attitudes chooses the sign of each from its immediate predecessor.
        // In particular, a stated quarter turn decides the direction of a half turn.
        const signOf = (
          last: Float64Array,
          next: Float64Array,
          second: number,
        ): number => {
          const turn = cosine(last, next);
          const angle = 2 * AutoMovieGeometryMath.degrees(
            AutoMovieGeometryMath.atan2(Math.sqrt(Math.max(0, 1 - turn * turn)), Math.abs(turn)),
          );
          if (angle < 180 - HALF_TURN) return turn < 0 ? -1 : 1;
          findings.push(tellApproach({
            kind: "missing", value: angle, expected: "A way round for half a turn",
            reason: `${name} makes half a turn up to the target at ${second} s, and nothing says which way round. It turns by the right hand about the side of its axis that points along +X, or else +Y, or else +Z.`,
            fix: "State one more pose on the way.",
          }, target.number));
          return halfTurn(last, next);
        };
        let last: Float64Array = near;
        through = through.map(({ second, value: one }) => {
          last = signOf(last, one, second) < 0 ? one.map((part) => -part) : one;
          return { second, value: last };
        });
        sign = signOf(last, met, target.second);
        const turn = cosine(near, met) * sign;
        // A longer way is determined by the intermediate poses. Bowing the chord
        // between antipodes would divide by the sine of a straight angle.
        // For unit quaternions separated by S^3 angle `angle` (`theta / 2`), normalized linear
        // interpolation deviates from an even 3D turn by at most `chordTurnLag(angle / 2)`.
        const angle: number = AutoMovieGeometryMath.atan2(
          Math.sqrt(Math.max(0, 1 - turn * turn)),
          Math.abs(turn),
        );
        bows =
          angle > NO_PART &&
          (turn <= 0 || chordTurnLag(angle / 2) > AutoMovieGeometryMath.radians(tolerance.angle)) &&
          (through.length === 0 || turn >= -NO_PART);
      }
      const left: Float64Array = near;
      near = met.map((one) => sign * one);
      const before: number = targets[k - 1]?.second ?? start;
      const asked: AutoMovieKinematicsApproachLaying.ITime = time(target);
      // What is there already has no way to set out on, so it may be asked for at that very second.
      const stays: boolean = asked.begin === target.second &&
        near.reduce((sum, one, c) => sum + (one - left[c]!) * (one - left[c]!), 0) <= unit * unit;
      const own: AutoMovieKinematicsApproachLaying.ITime = settleTime(
        stays ? { ...asked, begin: before } : asked,
        target,
        { start, before, last: k === targets.length - 1 },
        findings,
      );
      list.push({
        number: target.number,
        second: target.second,
        value: near,
        rate: rate && rate.map((one) => sign * one),
        time: own,
        step: stepOf(own.peak),
        through,
        bows,
        beside: beside(target),
      });
    }
    return {
      name,
      kind,
      ...(kind !== "scalar" && unknown.in !== undefined && { in: unknown.in }),
      start,
      value,
      over,
      targets: list,
      tolerance: unit,
      rate: over.length > 0 || !begin.rate
        ? new Float64Array(value.length)
        : begin.rate,
    };
  };

  const tracks: ITrack[] = [];
  if (unknown.root)
    for (const [kind, at, width, unit] of [
      ["place", 0, 3, tolerance.distance],
      ["attitude", 3, 4, AutoMovieGeometryMath.radians(tolerance.angle) / 2],
    ] as const)
      tracks.push(build(
        `the ${kind} of body ${unknown.body}`, kind, under?.[kind] ?? null,
        (body) => {
          const { values, rates } = roots(body);
          return { value: values.slice(at, at + width), rate: body.velocity && rates.slice(at, at + width) };
        },
        (target) => target.time, () => [], unit,
      ));
  for (const [index, coordinate] of unknown.coordinates.entries()) {
    const mine = (
      one: { readonly body: number; readonly coordinate: number },
    ): boolean =>
      one.body === unknown.body && one.coordinate === coordinate;
    tracks.push(build(
      `coordinate ${coordinate} of body ${unknown.body}`, "scalar", under?.coordinates[coordinate] ?? null,
      (body) => ({ value: body.values.slice(coordinate, coordinate + 1), rate: body.rates && body.rates.slice(coordinate, coordinate + 1) }),
      (target) => target.own.find(mine) ?? target.time,
      (target) => target.beside.filter(mine).flatMap((one) => {
        const begins: number = Math.max(one.begin, start);
        if (one.begin < start || !(one.end > begins))
          findings.push(tellApproach({
            kind: "conflict", value: one.begin, expected: `A begin from ${start} s on and an end behind it`,
            reason: `A movement beside the one to ${target.second} s runs from ${one.begin} s to ${one.end} s. ${one.end > begins ? `It begins at ${begins} s.` : "It is left out."}`, fix: "State the seconds in which it runs.",
          }, target.number));
        return one.end > begins ? [placeStep(stepOf(settlePeak(one.peak, target.number, findings)), begins, one.end - begins, 1, Float64Array.of(one.change))] : [];
      }),
      unknown.tolerances[index]!,
    ));
  }
  return tracks;
}

/**
 * Maximum 3D angular deviation in radians between normalized linear interpolation of two unit
 * quaternions separated by `2 * quarter` radians on S^3 (3D rotation angle `4 * quarter`) and
 * spherical linear interpolation.
 *
 * At `s* = sqrt(tan(quarter) / quarter - 1) / tan(quarter)`, the S^3 lag
 * `atan(s * tan(quarter)) - s * quarter` reaches its unique stationary maximum on `(0, 1)`.
 * Multiplying by 2 converts S^3 angle error to physical 3D rotation angle error.
 */
function chordTurnLag(quarter: number): number {
  const tangent: number = AutoMovieGeometryMath.tan(quarter);
  if (tangent === Infinity) return Math.PI / 2;
  const excess: number = tangent / quarter - 1;
  if (excess <= 0) return 0;
  const station: number = Math.sqrt(excess) / tangent;
  return 2 * (AutoMovieGeometryMath.atan2(station * tangent, 1) - station * quarter);
}

/** Degrees below half a turn from which nothing says which way round is the shorter one. */
const HALF_TURN = 1e-6;

/** Part of a unit axis below which a component counts as none. */
const NO_PART = 1e-9;

/** The sign of the second attitude with which half a turn goes by the right hand about the positive side of its axis. */
function halfTurn(near: Float64Array, met: Float64Array): 1 | -1 {
  const [one, other] = [near, met].map(
    ([x, y, z, w]): IAutoMovieQuaternion => ({ x: x!, y: y!, z: z!, w: w! }),
  );
  const { x, y, z } = AutoMovieGeometryQuaternion.multiply(
    other!,
    AutoMovieGeometryQuaternion.inverse(one!),
  );
  return ([x, y, z].find((part) => Math.abs(part) > NO_PART) ?? 1) > 0 ? 1 : -1;
}
