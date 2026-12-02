import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
} from "@automovie/interface";

import { prepareMotionIntervalLinear } from "./motionIntervalLinear";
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
  const named: IAutoMovieMotionClockInstant[] = [
    { name: MOTION_CLOCK_START, time: 0 },
    { name: MOTION_CLOCK_END, time: duration },
  ];
  for (const instant of instants) {
    if (named.some((other): boolean => other.name === instant.name))
      throw new Error(`A clock names "${instant.name}" once`);
    if (instant.time < 0 || instant.time > duration + 1e-9)
      throw new Error(
        `The instant "${instant.name}" lies outside the clock's duration`,
      );
    named.push({
      name: instant.name,
      time: Math.min(duration, instant.time),
    });
  }
  const sorted: IAutoMovieMotionClockInstant[] = instants
    .map(
      (i: IAutoMovieMotionClockInstant): IAutoMovieMotionClockInstant => ({
        name: i.name,
        time: Math.min(duration, i.time),
      }),
    )
    .sort(
      (
        a: IAutoMovieMotionClockInstant,
        b: IAutoMovieMotionClockInstant,
      ): number => a.time - b.time,
    );
  function at(name: string): number {
    const time: number | undefined = named.find(
      (instant: IAutoMovieMotionClockInstant): boolean => instant.name === name,
    )?.time;
    if (time === undefined)
      throw new Error(`The clock has no instant "${name}"`);
    return time;
  }
  function linear(start: string, end: string): (t: number) => number {
    return prepareMotionIntervalLinear(at(start), at(end));
  }
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function progress(start: string, end: string): (t: number) => number {
    const ratio: (t: number) => number = linear(start, end);
    return (t: number): number => share(ratio(t));
  }
  function envelope(
    rise: readonly [string, string],
    fall: readonly [string, string],
  ): (t: number) => number {
    const risen: (t: number) => number = progress(rise[0], rise[1]);
    const fallen: (t: number) => number = progress(fall[0], fall[1]);
    return (t: number): number => Math.max(0, risen(t) - fallen(t));
  }
  return {
    end: duration,
    instants: sorted,
    time: at,
    linear,
    ratio: progress,
    envelope,
    events: (): IAutoMovieMotionEvent[] =>
      sorted.map(
        (i: IAutoMovieMotionClockInstant): IAutoMovieMotionEvent => ({
          name: i.name,
          ratio: i.time / duration,
        }),
      ),
  };
}
