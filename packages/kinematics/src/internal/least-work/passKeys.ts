import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsKeyPassing } from "../../services/AutoMovieKinematicsKeyPassing";
import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { jerkRamp } from "../path-timing/jerkRamp";

/**
 * Find the rates at which the fastest movement through all keys passes each of them.
 *
 * One sweep forward keeps what the gain of speed can reach, and one back what the braking can
 * still take away. With seconds each rate is first lowered by the share of the way that has more
 * time to spare. Where a way beside it cannot be done in its seconds then, the least rate that
 * lets it is searched up to the share of the other one.
 */
export function passKeys(
  { ways, seconds, stated, speed, acceleration, braking, jerk, tolerance }: AutoMovieKinematicsKeyPassing.IProps,
): readonly number[] {
  const last: number = ways.length;
  const lengths: readonly number[] = ways.map(Math.abs);
  const signs: readonly number[] = ways.map(Math.sign);
  /** Whether the rate at a key follows from the ways beside it. */
  const passes = (key: number): boolean =>
    stated[key] === null &&
    key > 0 &&
    key < last &&
    acceleration !== null &&
    braking !== null &&
    signs[key - 1]! * signs[key]! > 0;
  // Speeds without their direction. One that leads against a way counts there as none.
  const speeds: number[] = stated.map(
    (rate: number | null, key: number): number =>
      passes(key) ? (speed ?? Infinity) : Math.abs(rate ?? 0),
  );
  const along = (key: number, way: number): number =>
    (stated[key] ?? 0) * signs[way]! < 0 ? 0 : speeds[key]!;

  for (let key: number = 1; key < last; ++key)
    if (passes(key))
      speeds[key] = Math.min(
        speeds[key]!,
        reach(along(key - 1, key - 1), lengths[key - 1]!, acceleration!, jerk),
      );
  for (let key: number = last - 1; key > 0; --key)
    if (passes(key))
      speeds[key] = Math.min(
        speeds[key]!,
        reach(along(key + 1, key), lengths[key]!, braking!, jerk),
      );

  if (seconds !== null) {
    /** The least seconds of a way, or `null` where its limits allow none. */
    const leastOf = (
      way: number,
      start: number,
      end: number,
    ): number | null => {
      const length: number = lengths[way]!;
      const timed = AutoMovieKinematicsPathTiming.time({
        along: [
          {
            curve: {
              kind: "scalar",
              width: 1,
              times: Float64Array.of(0, 1),
              coefficients: Float64Array.of(0, length, 0, 0),
            },
            speed,
            acceleration,
            braking,
            jerk,
            limit: null,
          },
        ],
        pace: { type: "fastest" },
        start: start / length,
        end: end / length,
        duration: null,
        marks: [],
        rests: [],
        tolerance,
      });
      return timed.success ? timed.value.least : null;
    };
    const greatest: readonly number[] = [...speeds];
    const shares: readonly number[] = ways.map((
      _: number,
      way: number,
    ): number =>
      lengths[way] === 0 || !(passes(way) || passes(way + 1))
        ? 1
        : Math.min(
            1,
            (leastOf(way, along(way, way), along(way + 1, way)) ?? seconds[way])! / seconds[way]!,
          ),
    );
    for (let key: number = 1; key < last; ++key)
      if (passes(key))
        speeds[key] = greatest[key]! * Math.min(shares[key - 1]!, shares[key]!);
    for (let key: number = 1; key < last; ++key) {
      if (!passes(key)) continue;
      const most: number = greatest[key]! *
        Math.max(shares[key - 1]!, shares[key]!);
      const lacks = (rate: number): boolean =>
        [
          [key - 1, along(key - 1, key - 1), rate] as const,
          [key, rate, along(key + 1, key)] as const,
        ].some(
          ([way, start, end]) =>
            (leastOf(way, start, end) ?? Infinity) > seconds[way]! + tolerance,
        );
      if (speeds[key]! < most && lacks(speeds[key]!))
        speeds[key] = AutoMovieGeometryMath.bracketedBisection(
          lacks,
          speeds[key]!,
          most,
          CLOSENESS * most,
        );
    }
  }
  return speeds.map((one: number, key: number): number =>
    stated[key] ?? (one === 0 ? 0 : signs[key]! * one),
  );
}

/** The greatest speed that is reached over a way from another one. */
function reach(
  from: number,
  way: number,
  pull: number,
  jerk: number | null,
): number {
  const even: number = Math.sqrt(from * from + 2 * pull * way);
  if (jerk === null || even === from) return even;
  return AutoMovieGeometryMath.bracketedBisection(
    (to: number): boolean => jerkRamp(from, to, { gain: pull, braking: pull, jerk }).way <= way,
    from,
    even,
    CLOSENESS * even,
    "lower",
  );
}

/** Width to which a speed is found, as a share of the greatest one it can be. */
const CLOSENESS: number = 1e-9;
