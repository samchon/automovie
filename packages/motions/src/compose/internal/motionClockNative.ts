import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
} from "@automovie/interface";

import { AutoMovieMotionInterval } from "./AutoMovieMotionInterval";

/*
 * Construct a validated clock.
 */
export function motionClockNative(
  duration: number,
  instants: readonly IAutoMovieMotionClockInstant[],
): IAutoMovieMotionClock {
  if (duration <= 0) throw new Error("A clock lasts a positive time");
  const times: Map<string, number> = new Map([
    [motionClockNative.START, 0],
    [motionClockNative.END, duration],
  ]);
  for (const instant of instants) {
    if (times.has(instant.name))
      throw new Error(`A clock names "${instant.name}" once`);
    if (instant.seconds < 0 || instant.seconds > duration + 1e-9)
      throw new Error(
        `The instant "${instant.name}" lies outside the clock's duration`,
      );
    times.set(instant.name, Math.min(duration, instant.seconds));
  }
  const sorted: IAutoMovieMotionClockInstant[] = instants
    .map(
      (i: IAutoMovieMotionClockInstant): IAutoMovieMotionClockInstant => ({
        name: i.name,
        seconds: times.get(i.name)!,
      }),
    )
    .sort(
      (
        a: IAutoMovieMotionClockInstant,
        b: IAutoMovieMotionClockInstant,
      ): number => a.seconds - b.seconds,
    );
  function at(name: string): number {
    const seconds: number | undefined = times.get(name);
    if (seconds === undefined)
      throw new Error(`The clock has no instant "${name}"`);
    return seconds;
  }
  function linear(from: string, to: string, seconds: number): number {
    return AutoMovieMotionInterval.linear(at(from), at(to), seconds);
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

/*
 * Clock construction and the readers that resolve a fixed window's two instants
 * once for every sample read on it.
 */
export namespace motionClockNative {
  /*
   * Every action's opening name, at zero seconds.
   */
  export const START: string = "start";

  /*
   * Every action's closing name, at its duration.
   */
  export const END: string = "end";

  /*
   * A fixed window's uniform and minimum-jerk readers, read through the clock's
   * own `linear` and `progress`, so a clock the author supplies keeps its own
   * timing law.
   * Parameter clock: The clock.
   * Parameter from: The window's opening instant.
   * Parameter to: The window's closing instant.
   * Returns: The readers.
   */
  export function prepare(
    clock: Pick<IAutoMovieMotionClock, "linear" | "progress">,
    from: string,
    to: string,
  ): AutoMovieMotionInterval.IPrepared {
    return {
      linear: (seconds: number): number => clock.linear(from, to, seconds),
      progress: (seconds: number): number => clock.progress(from, to, seconds),
    };
  }

  /*
   * A fixed rise and fall's envelope, read through the clock's own `envelope`,
   * so a clock the author supplies keeps its own timing law.
   * Parameter clock: The clock.
   * Parameter rise: The rise's opening and closing instants.
   * Parameter fall: The fall's opening and closing instants.
   * Returns: The envelope at a second.
   */
  export function prepareEnvelope(
    clock: Pick<IAutoMovieMotionClock, "envelope">,
    rise: readonly [string, string],
    fall: readonly [string, string],
  ): (seconds: number) => number {
    return (seconds: number): number => clock.envelope(rise, fall, seconds);
  }
}
