import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsApproachLaying } from "../../services/AutoMovieKinematicsApproachLaying";
import { refuseWay } from "../path-laying/refuseWay";
import type { IPoseState } from "../pose-joining/IPoseState";
import { localizeRoot } from "../pose-joining/localizeRoot";
import type { ICurveTerm } from "./ICurveTerm";
import type { ITrack } from "./ITrack";
import type { IUnitStep } from "./IUnitStep";
import { listOverTerms } from "./listOverTerms";
import { placeStep } from "./placeStep";
import { sumTerms } from "./sumTerms";

const PRODUCER = "AutoMovieKinematicsApproachLaying.lay";
const WORLD: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
const REST: Float64Array = new Float64Array(6);

/**
 * Turn between two targets up to which the straight way of the four numbers of an attitude
 * is taken, in degrees. There the root lags or leads an even turn by at most 0.92 degrees.
 */
const MOST_TURN = 90;

/**
 * The tracks of one body: the place and the attitude of its root, then its coordinates.
 *
 * @param under The curves of the body that still run, or `null`.
 * @param steps The steps of all peaks that the targets name.
 */
export function listTracks(
  { from, start, targets, tolerance }: AutoMovieKinematicsApproachLaying.IProps,
  unknown: IAutoMovieResolvedPart.IUnknown,
  under: IAutoMovieResolvedPieces | null,
  steps: ReadonlyMap<number, IUnitStep>,
): IAutoMovieStagingResult<readonly ITrack[]> {
  const poses: IAutoMovieResolvedPose.IBody[] = [];
  const halves: (IAutoMovieResolvedPose.IBody | null)[] = [];
  for (const [index, pose] of [from, ...targets.flatMap((target) => [target.pose, target.half ?? target.pose])].entries()) {
    const body = pose.bodies.find((one) => one.body === unknown.body);
    if (!body)
      return refuseWay(PRODUCER, {
        kind: "missing",
        value: unknown.body,
        expected: `A pose of body ${unknown.body} at each target and at the begin`,
        reason: `Body ${unknown.body} moves, and a pose that is handed on does not hold it.`,
        fix: "Hand on solved poses with all bodies that move.",
      }, index === 0 ? ["from"] : ["targets", (index - 1) >> 1]);
    if (index === 0 || index % 2 === 1) poses.push(body);
    else halves.push(targets[(index - 1) >> 1]!.half ? body : null);
  }
  const roots = (body: IAutoMovieResolvedPose.IBody): IPoseState => {
    const state: IPoseState = { values: new Float64Array(7), rates: new Float64Array(7) };
    const still = { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } };
    localizeRoot(body.root, body.velocity ?? still, WORLD, REST, state);
    return state;
  };

  const build = (
    name: string,
    kind: ITrack["kind"],
    curve: IAutoMovieStagedCurve | null,
    read: (body: IAutoMovieResolvedPose.IBody) => { readonly value: Float64Array; readonly rate: Float64Array | null },
    time: (target: AutoMovieKinematicsApproachLaying.ITarget) => AutoMovieKinematicsApproachLaying.ITime,
    beside: (target: AutoMovieKinematicsApproachLaying.ITarget) => readonly ICurveTerm[],
    unit: number,
  ): IAutoMovieStagingResult<ITrack> => {
    const begin = read(poses[0]!);
    const over: readonly ICurveTerm[] = curve ? listOverTerms(curve) : [];
    // The numbers of a running attitude are not brought to unit length, so it goes on in its own.
    const value: Float64Array = curve ? sumTerms(over, curve.width, start, "right").values : begin.value;
    const same: number = kind === "attitude" && begin.value.reduce((sum, one, c) => sum + one * value[c]!, 0) < 0 ? -1 : 1;
    const length: number = kind === "attitude" ? Math.sqrt(value.reduce((sum, one) => sum + one * one, 0)) : 1;
    if (begin.value.some((one, c) => Math.abs(same * one - value[c]! / length) > unit))
      return refuseWay(PRODUCER, {
        kind: "conflict",
        value: start,
        expected: `The state of ${name} on the curve that still runs, at ${start} s`,
        reason: `${name} is elsewhere at ${start} s than the curve that shall go on below its movement.`,
        fix: "Read the begin from this curve.",
      }, ["from"]);
    const list: ITrack.ITarget[] = [];
    let near: Float64Array = value;
    for (const [k, target] of targets.entries()) {
      const { value: met, rate } = read(poses[k + 1]!);
      const half: IAutoMovieResolvedPose.IBody | null = halves[k]!;
      let middle: Float64Array | null = half && read(half).value;
      let sign: number = 1;
      if (kind === "attitude") {
        const cosine = (a: Float64Array, b: Float64Array): number =>
          a.reduce((sum, one, c) => sum + one * b[c]!, 0) / Math.sqrt(a.reduce((sum, one) => sum + one * one, 0));
        const turn: number = cosine(near, met);
        if (turn < 0) sign = -1;
        const angle: number = 2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(Math.sqrt(Math.max(0, 1 - turn * turn)), Math.abs(turn)));
        // The numbers of an attitude carry a rounding of some 1e-16, which is 1e-6 of a degree here.
        if (angle > MOST_TURN + 1e-6)
          return refuseWay(PRODUCER, {
            kind: "unsupported",
            value: angle,
            expected: `A turn by at most ${MOST_TURN} degrees between two targets`,
            reason: `${name} turns by ${angle} degrees up to the target at ${target.second} s.`,
            fix: "State one more pose on the way.",
          }, ["targets", k]);
        if (middle && cosine(near, middle) < 0) middle = middle.map((one) => -one);
      }
      near = met.map((one) => sign * one);
      const own = time(target);
      list.push({
        second: target.second, value: near, rate: rate && rate.map((one) => sign * one),
        time: own, step: steps.get(own.peak)!, half: middle, beside: beside(target),
      });
    }
    return {
      success: true,
      value: {
        name, kind, start, value, over, targets: list, tolerance: unit,
        rate: curve || !begin.rate ? new Float64Array(value.length) : begin.rate,
      },
    };
  };

  const tracks: ITrack[] = [];
  if (unknown.root)
    for (const [kind, at, width, unit] of [
      ["place", 0, 3, tolerance.distance],
      ["attitude", 3, 4, AutoMovieGeometryMath.radians(tolerance.angle) / 2],
    ] as const) {
      const track = build(
        `the ${kind} of body ${unknown.body}`, kind, under?.[kind] ?? null,
        (body) => {
          const { values, rates } = roots(body);
          return { value: values.slice(at, at + width), rate: body.velocity && rates.slice(at, at + width) };
        },
        (target) => target.time, () => [], unit,
      );
      if (!track.success) return track;
      tracks.push(track.value);
    }
  for (const coordinate of unknown.coordinates) {
    const mine = (one: { readonly body: number; readonly coordinate: number }): boolean =>
      one.body === unknown.body && one.coordinate === coordinate;
    const track = build(
      `coordinate ${coordinate} of body ${unknown.body}`, "scalar", under?.coordinates[coordinate] ?? null,
      (body) => ({ value: body.values.slice(coordinate, coordinate + 1), rate: body.rates && body.rates.slice(coordinate, coordinate + 1) }),
      (target) => target.own.find(mine) ?? target.time,
      (target) => target.beside.filter(mine).map((one) =>
        placeStep(steps.get(one.peak)!, one.begin, one.end - one.begin, 1, Float64Array.of(one.change))),
      Math.min(tolerance.distance, tolerance.angle),
    );
    if (!track.success) return track;
    tracks.push(track.value);
  }
  return { success: true, value: tracks };
}
