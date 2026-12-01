import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionClockPhase,
  IAutoMovieMotionEvent,
  IAutoMovieMotionPhraseDurations,
} from "@automovie/interface";

import { motionIntervalLinear } from "./AutoMovieMotionInterval";
import type { IMotionIntervalPrepared } from "./AutoMovieMotionInterval";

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
  const times: Map<string, number> = new Map([
    [motionClock.START, 0],
    [motionClock.END, duration],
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

/*
 * The clock of one action: its duration and its named instants, and the only
 * owner of progress between two of them.
 *
 * A primitive asks the clock how far the action is between two instants and
 * never does window arithmetic of its own, so every channel of an action moves
 * on the same instants and a partner's action or an interrupt row reads the
 * same names. The shared names are Kendon's gesture phases with a contact
 * (Kendon 1980; McNeill 1992): `prepare`, `strokeStart`, `contact`,
 * `strokeEnd`, `retract`. A family adds its own (`chamber`, `takeoff`,
 * `landing`). `start` and `end` always exist, at 0 and at the duration.
 */
export namespace motionClock {
  /*
   * The instant every clock has at 0 seconds.
   */
  export const START: string = "start";

  /*
   * The instant every clock has at its duration.
   */
  export const END: string = "end";

  /*
   * A fixed window's uniform and minimum-jerk readers, read through the
   * clock's own `linear` and `progress`, so a clock the author supplies keeps
   * its own timing law.
   * Parameter clock: The clock.
   * Parameter from: The window's opening instant.
   * Parameter to: The window's closing instant.
   * Returns: The readers.
   */
  export function prepare(
    clock: Pick<IAutoMovieMotionClock, "linear" | "progress">,
    from: string,
    to: string,
  ): IMotionIntervalPrepared {
    return {
      linear: (seconds: number): number => clock.linear(from, to, seconds),
      progress: (seconds: number): number => clock.progress(from, to, seconds),
    };
  }

  /*
   * A fixed rise and fall's envelope, read through the clock's own
   * `envelope`, so a clock the author supplies keeps its own timing law.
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

  /*
   * A clock from phases laid end to end: each phase's name is the instant that
   * opens it, and the duration is the sum of the lengths.
   * Parameter phases: The phases in order.
   * Returns: The clock.
   * On a negative length, or what of refuses.
   */
  export function sequence(
    phases: readonly IAutoMovieMotionClockPhase[],
  ): IAutoMovieMotionClock {
    const instants: IAutoMovieMotionClockInstant[] = [];
    let seconds: number = 0;
    for (const phase of phases) {
      if (phase.seconds < 0)
        throw new Error(`The phase "${phase.name}" has a negative length`);
      instants.push({ name: phase.name, seconds });
      seconds += phase.seconds;
    }
    return motionClock(seconds, instants);
  }

  /*
   * The standard instants of a phrase in time order, between `start` and `end`:
   * the synchronisation points BML 1.0 gives every behaviour.
   */
  export const PHRASE: readonly [
    "ready",
    "strokeStart",
    "stroke",
    "strokeEnd",
    "relax",
  ] = ["ready", "strokeStart", "stroke", "strokeEnd", "relax"];

  /*
   * A clock with the standard instants of a phrase: `start`, `ready`,
   * `strokeStart`, `stroke` (the instant of contact or of greatest extent),
   * `strokeEnd`, `relax`, `end`. A phase of no length puts its two instants at
   * one time, so every phrase has every name and two actions can be aligned by
   * any of them.
   * Parameter durations: The six phase lengths.
   * Returns: The clock.
   * On a negative length, or a phrase of no length.
   */
  export function phrase(
    durations: IAutoMovieMotionPhraseDurations,
  ): IAutoMovieMotionClock {
    const lengths: readonly number[] = [
      durations.prepare,
      durations.wait ?? 0,
      durations.attack,
      durations.follow ?? 0,
      durations.hold ?? 0,
      durations.retract,
    ];
    const instants: IAutoMovieMotionClockInstant[] = [];
    let seconds: number = 0;
    lengths.forEach((length: number, i: number): void => {
      if (length < 0) throw new Error("A phrase's phase has a negative length");
      seconds += length;
      if (i < PHRASE.length) instants.push({ name: PHRASE[i]!, seconds });
    });
    return motionClock(seconds, instants);
  }

  /*
   * Phases laid end to end a number of times, for a movement that repeats (a
   * wave, a pump, a key press). Each repetition's phases are numbered from 1:
   * `down` and `up` repeated twice are `down1`, `up1`, `down2`, `up2`.
   * Parameter span: The phases of one repetition, in order.
   * Parameter count: How many repetitions; a positive integer.
   * Returns: The phases, for sequence.
   * On a count that is not a positive integer.
   */
  export function repeat(
    span: readonly IAutoMovieMotionClockPhase[],
    count: number,
  ): IAutoMovieMotionClockPhase[] {
    if (count <= 0)
      throw new Error("A movement repeats a positive whole number of times");
    return Array.from(
      { length: count },
      (_: unknown, i: number): IAutoMovieMotionClockPhase[] =>
        span.map(
          (phase: IAutoMovieMotionClockPhase): IAutoMovieMotionClockPhase => ({
            name: `${phase.name}${i + 1}`,
            seconds: phase.seconds,
          }),
        ),
    ).flat();
  }

  /*
   * Progress of a movement that passes a point at speed: a minimum-jerk
   * movement from `from` to `to` scaled so it is 1 at `at`, the instant the
   * point is passed, and more than 1 after it. When `to` is at `at` the
   * movement is arrested at its peak speed (a fist met by a body): it is the
   * first half of a minimum-jerk movement, and stays 1 from then on.
   * Parameter clock: The clock.
   * Parameter window: The instants the movement starts, passes the point and ends
   * at.
   * Parameter seconds: Seconds since the action's start.
   * Returns: 0 until the start, 1 at the point, the overshoot's share after it.
   */
  export function through(
    clock: IAutoMovieMotionClock,
    window: readonly [string, string, string],
    seconds: number,
  ): number {
    const a: number = clock.at(window[0]);
    const b: number = clock.at(window[1]);
    const c: number = clock.at(window[2]);
    if (b - a < 1e-12) return seconds >= b ? 1 : 0;
    const arrested: boolean = c - b < 1e-9;
    const k: number = arrested ? 0.5 : (b - a) / (c - a);
    const u: number =
      seconds <= b || arrested
        ? k * clock.linear(window[0], window[1], seconds)
        : k + (1 - k) * clock.linear(window[1], window[2], seconds);
    return (
      AutoMovieEngineMotionSampling.minimumJerkShare(u) /
      AutoMovieEngineMotionSampling.minimumJerkShare(k)
    );
  }

  /*
   * Whole cycles of a sine over a window, grown in over the first half cycle
   * and out over the last by minimum-jerk shares, read through the clock's own
   * `linear` (a wave, a pump, a nod).
   * Parameter clock: The clock.
   * Parameter window: The instants the oscillation opens and closes at.
   * Parameter cycles: How many cycles; positive.
   * Returns: The swing in [-1, 1] at seconds since the action's start.
   * On a count that is not positive.
   */
  export function prepareWave(
    clock: Pick<IAutoMovieMotionClock, "linear">,
    window: readonly [string, string],
    cycles: number,
  ): (seconds: number) => number {
    if (cycles <= 0)
      throw new Error("A movement repeats a positive whole number of times");
    const from: string = window[0];
    const to: string = window[1];
    const half: number = 1 / (2 * cycles);
    return (seconds: number): number => {
      const u: number = clock.linear(from, to, seconds);
      const grown: number =
        AutoMovieEngineMotionSampling.minimumJerkShare(Math.min(1, u / half)) *
        AutoMovieEngineMotionSampling.minimumJerkShare(
          Math.min(1, (1 - u) / half),
        );
      return grown * Math.sin(2 * Math.PI * cycles * u);
    };
  }

  /*
   * A clock with each of its spans stretched by a factor of its own. A span
   * runs from one instant to the next in time order and is named by the instant
   * that opens it; the first span is opened by `start`.
   * Parameter clock: The clock.
   * Parameter factor: The factor of the span an instant opens; positive.
   * Returns: The stretched clock, with the same instant names.
   * On a factor that is not positive.
   */
  export function stretch(
    clock: IAutoMovieMotionClock,
    factor: (opening: string) => number,
  ): IAutoMovieMotionClock {
    const instants: IAutoMovieMotionClockInstant[] = [];
    let opening: string = START;
    let before: number = 0;
    let seconds: number = 0;
    function advance(until: number): void {
      const f: number = factor(opening);
      if (f <= 0)
        throw new Error(
          `The span "${opening}" opens is stretched by a positive factor`,
        );
      seconds += f * (until - before);
      before = until;
    }
    for (const instant of clock.instants) {
      advance(instant.seconds);
      instants.push({ name: instant.name, seconds });
      opening = instant.name;
    }
    advance(clock.duration);
    return motionClock(seconds, instants);
  }

  /*
   * A clock performed at another tempo: every span is stretched by the tempo
   * except the spans opened by the instants named in `fixed`, whose lengths
   * physics sets (a flight, a fall, a recoil) and no manner changes.
   * Parameter clock: The clock.
   * Parameter tempo: The factor on every other span's length; positive, 1 for no
   * change.
   * Parameter fixed: The instants that open the spans left as they are; none when
   * absent.
   * Returns: The scaled clock, with the same instant names.
   * On a tempo that is not positive, or a fixed name the clock
   * lacks.
   */
  export function scale(
    clock: IAutoMovieMotionClock,
    tempo: number,
    fixed: readonly string[] = [],
  ): IAutoMovieMotionClock {
    for (const name of fixed) clock.at(name);
    return stretch(clock, (opening: string): number =>
      fixed.includes(opening) ? 1 : tempo,
    );
  }

  /*
   * A clock whose named instant falls on a given second: the spans before the
   * instant are stretched by one factor so it lands there, and the spans after
   * it keep their lengths. Two roles of a mutual action align their clocks to
   * the meeting's shared instant this way.
   * Parameter clock: The clock.
   * Parameter instant: The instant to place.
   * Parameter seconds: Where it falls, seconds since the action's start; positive.
   * Returns: The aligned clock, with the same instant names.
   * When the instant is at the action's start, or the second is
   * not positive.
   */
  export function align(
    clock: IAutoMovieMotionClock,
    instant: string,
    seconds: number,
  ): IAutoMovieMotionClock {
    const at: number = clock.at(instant);
    if (at <= 0 || seconds <= 0)
      throw new Error(
        `The instant "${instant}" is aligned from a positive time to a positive time`,
      );
    const factor: number = seconds / at;
    let before: boolean = true;
    return stretch(clock, (opening: string): number => {
      if (opening !== START && clock.at(opening) >= at - 1e-12) before = false;
      return before ? factor : 1;
    });
  }
}
