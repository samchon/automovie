import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IJerkCourse } from "./IJerkCourse";
import type { IJerkDips } from "./IJerkDips";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingStretch } from "./ITimingStretch";
import { fastJerkCourse } from "./fastJerkCourse";
import { jerkCourse } from "./jerkCourse";
import { jerkRamp } from "./jerkRamp";
import { slowLimits } from "./slowLimits";

/**
 * The course of one duration above the least, or `null` for one that no course has. An
 * end has a speed.
 *
 * 1. Up to the time of one even change from the begin to the end, all limits are lowered
 *    as if time ran slower.
 * 2. Up to the time at the lower of both speeds, it keeps the speed of the begin for a
 *    while, changes it once and keeps that of the end. At rest it waits there.
 * 3. Beyond, its speed falls below both in between.
 *
 * @param dips The speeds to which it may fall, or `null` when an end is at rest.
 */
export function longJerkCourse(
  limits: IStraightLimits,
  stretch: ITimingStretch,
  dips: IJerkDips | null,
  duration: number,
): IJerkCourse | null {
  const { from, to, start, end }: ITimingStretch = stretch;
  const length: number = to - from;
  const greatest: number = Math.max(start, end);
  if (duration <= (2 * length) / (start + end)) {
    const shorter = (factor: number): boolean =>
      (fastJerkCourse(slowLimits(limits, factor, greatest), stretch)?.seconds ??
        Infinity) <
        duration;
    let high: number = 2;
    while (shorter(high)) high *= 2;
    const factor: number = AutoMovieGeometryMath.bracketedBisection(
      shorter,
      1,
      high,
      high * CLOSENESS,
      "lower",
    );
    return fastJerkCourse(slowLimits(limits, factor, greatest), stretch);
  }
  const ramp: IJerkCourse = jerkRamp(start, end, limits);
  const lowest: number = Math.min(start, end);
  if (dips === null || duration <= ramp.seconds + (length -
    ramp.way) / lowest) {
    const waits: number = duration - ramp.seconds;
    const last: number = Math.min(
      waits,
      Math.max(0, (length - ramp.way - start * waits) / (end - start)),
    );
    return {
      seconds: duration,
      way: ramp.way,
      segments: [
        { seconds: waits - last, acceleration: 0, jerk: 0 },
        ...ramp.segments,
        { seconds: last, acceleration: 0, jerk: 0 },
      ],
    };
  }
  const { upper, until, lower, again }: IJerkDips = dips;
  if (duration > until && (lower === null || duration < again)) return null;
  const quicker = (speed: number): boolean => jerkCourse(limits, stretch, speed).seconds <
    duration;
  const [fast, slow]: readonly [number, number] = duration > until && lower !== null
    ? [lower, 0]
    : [lowest, upper];
  return jerkCourse(
    limits,
    stretch,
    AutoMovieGeometryMath.bracketedBisection(
      quicker,
      fast,
      slow,
      lowest * CLOSENESS,
      "lower",
    ),
  );
}

/**
 * Width to which a factor or a speed is found, a share of it. The duration was stated, so
 * what it misses would move the end.
 */
const CLOSENESS = 1e-12;
