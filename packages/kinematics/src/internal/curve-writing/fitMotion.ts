import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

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
  readonly name: string;
  readonly tell: IPasses["tell"];
  readonly before?: IFittedBefore<IRootCurves>;
}): IAutoMovieStagingResult<IRootCurves> {
  const { interval, read, tolerance, speeds = {}, acceleration, name, tell, before } = props;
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
  return {
    success: true,
    value: { place: place.value, attitude: attitude.value },
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}
