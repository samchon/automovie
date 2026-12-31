import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import { relativeMotion } from "../frame-moving/relativeMotion";
import type { IPasses } from "../leg-solving/IPasses";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IFittedBefore } from "./IFittedBefore";
import type { IRootCurves } from "./IRootCurves";
import { fitCurve } from "./fitCurve";
import { joinInstants } from "./joinInstants";
import { standCurve } from "./standCurve";

/**
 * Write a frame whose movement is known at every second as curves of its place and attitude.
 *
 * @param props.bends Seconds at which the movement may bend. Those outside of the interval are
 *   left out.
 * @param props.joinSolvedBends Treat rounded times from independent limb solves as one instant,
 *   preserving its incoming and outgoing motion. Authored knots otherwise keep their own times.
 * @param props.read Reads it in the axes in which it is written.
 * @param props.speeds Greatest errors of its speed and of its turning speed. One that is absent is not compared.
 * @param props.acceleration Greatest error of its acceleration. Absent, it is not compared.
 * @param props.turning Greatest error of its turning acceleration, degrees per second squared. Absent, it is not compared.
 * @param props.bound Bounds what `read` gives between two bends as `IFitProof.rates` does, or gives `null` where nothing
 *   bounds it. The time over which it leaves the curves open between the compared seconds is told. Absent, the curves are
 *   compared at single seconds alone and nothing is told of it.
 * @param props.open Takes the hull of that time instead of `tell`, for a caller that tells it later.
 * @param props.name What moves, for a finding.
 * @param props.tell Takes a finding without a place.
 * @param props.before An earlier answer to the same props but for the movement and its bends.
 */
export function fitMotion(props: {
  readonly interval: IAutoMovieMotionInterval;
  readonly bends: Iterable<number>;
  readonly joinSolvedBends?: boolean;
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<ReturnType<typeof relativeMotion>>;
  readonly tolerance: IAutoMovieTolerance;
  readonly speeds?: { readonly linear?: number; readonly angular?: number };
  readonly acceleration?: number;
  readonly turning?: number;
  readonly bound?: (kind: "place" | "attitude", start: number, end: number) => Float64Array | null;
  readonly open?: (one: IAutoMovieMotionInterval) => void;
  readonly name: string;
  readonly tell: IPasses["tell"];
  readonly before?: IFittedBefore<IRootCurves>;
}): IAutoMovieStagingResult<IRootCurves> {
  const { interval, read, tolerance, speeds = {}, acceleration, bound, name, tell, before } = props;
  // The four numbers of two attitudes are half of the angle between them apart.
  const halfOf = (degrees: number): number => AutoMovieGeometryMath.radians(degrees) /
    2;
  /** What is compared of a curve beside its values. */
  const compared = (kind: "place" | "attitude"): { readonly rate?: number; readonly change?: number } => {
    const [rate, change]: readonly (number | undefined)[] = kind === "place"
      ? [speeds.linear, acceleration]
      : [speeds.angular, props.turning].map((degrees) => degrees === undefined ? undefined : halfOf(degrees));
    return { ...(rate !== undefined && { rate }), ...(change !== undefined && { change }) };
  };
  const { start, end } = interval;
  if (end <= start) {
    const one: ReturnType<typeof read> = read(start, "right");
    if (!one.success) return one;
    return {
      success: true,
      value: {
        place: standCurve("place", one.value.place.values, interval),
        attitude: standCurve("attitude", one.value.attitude.values, interval),
      },
      ...(one.warnings?.length ? { warnings: one.warnings } : {}),
    };
  }
  const bends = secondsWithin(interval, props.bends);
  const { seconds, read: sample } = props.joinSolvedBends
    ? joinInstants(bends, read)
    : { seconds: bends, read };
  // Share one FK evaluation per `(second, side)` across the place and attitude fits,
  // recording reader warnings once per cold sample in exact encounter order.
  const sampled: Map<string, ReturnType<typeof read>> = new Map();
  const warnings: StagedFinding[] = [];
  const readShared = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ReturnType<typeof read> => {
    const key: string = `${side}:${Object.is(second, -0) ? "-0" : second}`;
    const hit: ReturnType<typeof read> | undefined = sampled.get(key);
    if (hit !== undefined) return hit;
    const one: ReturnType<typeof read> = sample(second, side);
    if (one.success && one.warnings?.length) warnings.push(...one.warnings);
    sampled.set(key, one);
    return one;
  };
  // A projection can have no law on the incoming face at the first
  // second and a regular law on the rest. Ask the two sides separately.
  // An infinite rate requests subdivision without asserting continuity.
  const recover = (kind: "place" | "attitude", rates: NonNullable<typeof bound>) => {
    const children = new Map<number, Map<number, Float64Array | null>>();
    const readRates = (from: number, to: number): Float64Array | null => {
      const known = children.get(from)?.get(to);
      return known === undefined ? rates(kind, from, to) : known;
    };
    const remember = (from: number, to: number, value: Float64Array | null): void => {
      const row = children.get(from);
      if (row) row.set(to, value);
      else children.set(from, new Map([[to, value]]));
    };
    return (from: number, to: number): Float64Array | null => {
      const whole = readRates(from, to);
      if (whole !== null || to - from <= tolerance.time) return whole;
      const middle = from + (to - from) / 2;
      if (middle <= from || middle >= to) return null;
      const left = readRates(from, middle);
      const right = readRates(middle, to);
      if (left === null && right === null) return null;
      remember(from, middle, left);
      remember(middle, to, right);
      return Float64Array.of(Infinity, Infinity, Infinity, Infinity, Infinity);
    };
  };
  /** Where the place or the attitude was met at the compared seconds alone. */
  const open: IAutoMovieMotionInterval[] = [];
  const fit = (
    kind: "place" | "attitude",
  ): IAutoMovieStagingResult<IAutoMovieStagedCurve> =>
    fitCurve({
      kind,
      seconds,
      read: (second, side) => {
        const one: ReturnType<typeof read> = readShared(second, side);
        return one.success ? { success: true, value: one.value[kind] } : one;
      },
      tolerance: kind === "place" ? tolerance.distance : halfOf(tolerance.angle),
      shortest: tolerance.time,
      ...compared(kind),
      ...(bound === undefined ? {} : {
        bound: recover(kind, bound),
        open: (start: number, end: number) => open.push({ start, end }),
      }),
      name,
      tell,
      ...(before === undefined ? {} : { before: { ...before, curves: before.curves[kind] } }),
    });
  const place: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fit("place");
  if (!place.success)
    return warnings.length > 0
      ? { ...place, warnings: [...warnings, ...(place.warnings ?? [])] }
      : place;
  const attitude: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fit(
    "attitude",
  );
  if (!attitude.success)
    return warnings.length > 0
      ? { ...attitude, warnings: [...warnings, ...(attitude.warnings ?? [])] }
      : attitude;
  if (open.length > 0) {
    const from: number = Math.min(...open.map((one) => one.start));
    const to: number = Math.max(...open.map((one) => one.end));
    if (props.open !== undefined) props.open({ start: from, end: to });
    else tell(
      stagingFinding({
        kind: "undecided",
        // The curves stay usable. The finding says that nothing certifies them there.
        severity: "warning",
        segments: [],
        value: `${from} to ${to} s`,
        expected: "A movement that something bounds between the seconds at which its curve is compared with it",
        reason: `${name} was compared with its curve at single seconds between ${from} and ${to} s. Nothing bounds how far it leaves the curve between them.`,
        fix: "Keep a frame that is laid onto a surface on one face and one between others where these agree in their direction, or key the movement where it has to be exact.",
      }),
      from,
    );
  }
  return {
    success: true,
    value: { place: place.value, attitude: attitude.value },
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}
