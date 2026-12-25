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
import type { IRootCurves } from "./IRootCurves";
import { fitCurve } from "./fitCurve";
import { standCurve } from "./standCurve";

/**
 * Write a frame whose movement is known at every second as curves of its place and attitude.
 *
 * @param props.bends Seconds at which the movement may bend. Those outside of the interval are
 *   left out.
 * @param props.read Reads it in the axes in which it is written.
 * @param props.speeds Greatest errors of its speed and of its turning speed. One that is absent is not compared.
 * @param props.name What moves, for a finding.
 * @param props.tell Takes a finding without a place.
 */
export function fitMotion(props: {
  readonly interval: IAutoMovieMotionInterval;
  readonly bends: Iterable<number>;
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<ReturnType<typeof relativeMotion>>;
  readonly tolerance: IAutoMovieTolerance;
  readonly speeds?: { readonly linear?: number; readonly angular?: number };
  readonly name: string;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<IRootCurves> {
  const { interval, read, tolerance, speeds = {}, name, tell } = props;
  // The four numbers of two attitudes are half of the angle between them apart.
  const halfOf = (degrees: number): number => AutoMovieGeometryMath.radians(degrees) /
    2;
  const rate: number | undefined = speeds.linear;
  const turning: number | undefined = speeds.angular === undefined
    ? undefined
    : halfOf(speeds.angular);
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
    };
  }
  const seconds: readonly number[] = secondsWithin(interval, props.bends);
  const fit = (
    kind: "place" | "attitude",
  ): IAutoMovieStagingResult<IAutoMovieStagedCurve> =>
    fitCurve({
      kind,
      seconds,
      read: (second, side) => {
        const one: ReturnType<typeof read> = read(second, side);
        return one.success ? { success: true, value: one.value[kind] } : one;
      },
      tolerance: kind === "place" ? tolerance.distance : halfOf(tolerance.angle),
      ...(kind === "place" ? { ...(rate === undefined ? {} : { rate }) } : { ...(turning === undefined ? {} : { rate: turning }) }),
      name,
      tell,
    });
  const place: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fit("place");
  if (!place.success) return place;
  const attitude: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fit(
    "attitude",
  );
  if (!attitude.success) return attitude;
  return {
    success: true,
    value: { place: place.value, attitude: attitude.value },
  };
}
