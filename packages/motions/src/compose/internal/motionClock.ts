import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieEntry,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
} from "@automovie/interface";

import { motionIntervalLinear } from "./motionIntervalLinear";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";
import { MOTION_CLOCK_END } from "./MOTION_CLOCK_END";

/*
 * A clock from a duration and its named instants.
 * Parameter duration: Duration, seconds.
 * Parameter instants: The named instants, in any order.
 * Returns: The clock.
 * On a duration that is not positive, a reserved or repeated
 * name, or an instant outside the duration.
 */
export function motionClock(
  duration: number,
  instants: readonly IAutoMovieMotionClockInstant[],
): IAutoMovieMotionClock {
  if (duration <= 0) throw new Error("A clock lasts a positive time");
  const times: IAutoMovieEntry<string, number>[] = [{ key: MOTION_CLOCK_START, value: 0 }, { key: MOTION_CLOCK_END, value: duration }];
  for (const instant of instants) {
    if (times.some((entry: IAutoMovieEntry<string, number>): boolean => entry.key === instant.name))
      throw new Error(`A clock names "${instant.name}" once`);
    if (instant.seconds < 0 || instant.seconds > duration + 1e-9)
      throw new Error(
        `The instant "${instant.name}" lies outside the clock's duration`,
      );
    {
const at: number = times.findIndex((entry: IAutoMovieEntry<string, number>): boolean => entry.key === instant.name);
const next: IAutoMovieEntry<string, number> = { key: instant.name, value: Math.min(duration, instant.seconds) };
if (at < 0) times.push(next);
else times[at] = next;
}
  }
  const sorted: IAutoMovieMotionClockInstant[] = instants
    .map(
      (i: IAutoMovieMotionClockInstant): IAutoMovieMotionClockInstant => ({
        name: i.name,
        seconds: times.findLast((entry: IAutoMovieEntry<string, number>): boolean => entry.key === i.name)!.value,
      }),
    )
    .sort(
      (
        a: IAutoMovieMotionClockInstant,
        b: IAutoMovieMotionClockInstant,
      ): number => a.seconds - b.seconds,
    );
  function at(name: string): number {
    const seconds: number | undefined = times.findLast((entry: IAutoMovieEntry<string, number>): boolean => entry.key === name)?.value;
    if (seconds === undefined)
      throw new Error(`The clock has no instant "${name}"`);
    return seconds;
  }
  function linear(from: string, to: string, seconds: number): number {
    return motionIntervalLinear(at(from), at(to), seconds);
  }
  function progress(from: string, to: string, seconds: number): number {
    return AutoMovieEngineMotionSampling.minimumJerkShare(
      linear(from, to, seconds),
    );
  }
  const envelope: IAutoMovieMotionClock["envelope"] = (
    rise: readonly [string, string],
    fall: readonly [string, string],
    seconds: number,
  ): number =>
    Math.max(
      0,
      progress(rise[0], rise[1], seconds) - progress(fall[0], fall[1], seconds),
    );
  return {
    duration,
    instants: sorted,
    at,
    linear,
    progress,
    envelope,
    events: (): IAutoMovieMotionEvent[] =>
      sorted.map(
        (i: IAutoMovieMotionClockInstant): IAutoMovieMotionEvent => ({
          name: i.name,
          share: i.seconds / duration,
        }),
      ),
  };
}
