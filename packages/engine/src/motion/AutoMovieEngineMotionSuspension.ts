import type {
  IAutoMovieMotionSuspension,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import {
  type dampedOscillator,
  prepareDampedOscillator,
} from "./internal/secondary/dampedOscillator";

/**
 * A sprung body's pitch, roll and heave on its chassis, driven by the chassis's
 * acceleration and read as a pure function of time.
 */
export namespace AutoMovieEngineMotionSuspension {
  /** The longest default knot spacing, seconds. */
  export const STEP: number = 1 / 240;

  /**
   * Prepare a sprung body, such as a car body on its springs, to dive under
   * braking, squat under acceleration, roll out of a turn and heave over a
   * crest, with its springs' lag and overshoot.
   *
   * Each mode is a damped harmonic oscillator about its quasi-static value:
   * `θ'' + 2ζω θ' + ω² θ = ω² θ_s(t)`. The quasi-static pitch and roll are the
   * gradient times the acceleration in g, `m a h / k` of a body of mass `m`
   * whose centre is `h` above the axis on springs of rate `k` (Milliken and
   * Milliken, Race Car Vehicle Dynamics, 1995, ch. 18): pitch nose down by
   * `−a_z`, roll to the right by `a_x`. Heave obeys `x'' + 2ζω x' + ω² x =
   * −a_y`, so the body sinks by `a_y / ω²` while the chassis accelerates up.
   * Gravity's own static sag is in the rest pose and is not repeated here.
   *
   * The acceleration is read on knots at most `step` apart, with every `breaks`
   * second a knot too, and is taken as linear between knots. Each interval's
   * line is fitted through two reads inside it, at a quarter and three quarters
   * of its length, so a drive that jumps at a break, as a trapezoid speed
   * profile's acceleration does, is read on the correct side and solved
   * exactly. Each interval is advanced by the oscillator's exact triangle-hold
   * response (Franklin, Powell and Workman, Digital Control of Dynamic Systems,
   * 1998, ch. 6), the same solution the secondary-motion chains use, so the
   * knot spacing adds no integration error, and the body neither drifts nor
   * loses stability. The body starts settled at the drive's quasi-static value
   * at `from`, holds that state before it, and after `to` settles under the
   * drive held at its value there. A zero-width interval holds the settled
   * state at its single second.
   *
   * @param props The chassis acceleration, the three modes and the interval.
   * @returns The prepared body, or a refusal when the interval runs backward,
   *   the knot step is not positive, or a mode has a nonpositive frequency or a
   *   negative damping ratio.
   */
  export function prepare(
    props: IAutoMovieMotionSuspension.IProps,
  ): IAutoMovieMotionSuspension.ISuccess | IAutoMovieMotionSuspension.IFailure {
    const step: number = props.step ?? STEP;
    if (props.end < props.start)
      return {
        success: false,
        reason: `the interval ends at ${props.end} s before it starts at ${props.start} s`,
      };
    if (step <= 0)
      return {
        success: false,
        reason: `the knot step ${step} s is not positive`,
      };
    const refusal: string | null =
      refuse("pitch", props.pitch) ??
      refuse("roll", props.roll) ??
      refuse("heave", props.heave);
    if (refusal !== null) return { success: false, reason: refusal };
    const modes: readonly IMode[] = [
      prepareMode(props.pitch, (a: IAutoMovieVector3): number => {
        return (-props.pitch.gradient * a.z) / AutoMovieEngineGravity.STANDARD;
      }),
      prepareMode(props.roll, (a: IAutoMovieVector3): number => {
        return (props.roll.gradient * a.x) / AutoMovieEngineGravity.STANDARD;
      }),
      {
        squared:
          2 * Math.PI * props.heave.frequency *
          (2 * Math.PI * props.heave.frequency),
        drive: (a: IAutoMovieVector3): number => -a.y,
        prepareAdvance: prepareAdvance(props.heave),
      },
    ];

    // Knots: the grid from `from`, every break inside the interval, and `to`.
    const knots: number[] = [props.start];
    for (let k: number = 1; props.start + k * step < props.end; ++k)
      knots.push(props.start + k * step);
    for (const time of props.breaks ?? [])
      if (time > props.start && time < props.end) knots.push(time);
    if (props.end > props.start) knots.push(props.end);
    knots.sort((a: number, b: number): number => a - b);
    const times: number[] = knots.filter(
      (time: number, i: number): boolean => i === 0 || time !== knots[i - 1],
    );

    // Each interval's drive line per mode, `start + slope τ`, from two reads
    // inside it; then the exact state at every knot, once, in time order.
    const lines: ILine[][] = [];
    for (let i: number = 0; i + 1 < times.length; ++i) {
      const length: number = times[i + 1]! - times[i]!;
      const early: IAutoMovieVector3 = props.acceleration(
        times[i]! + length / 4,
      );
      const late: IAutoMovieVector3 = props.acceleration(
        times[i]! + (3 * length) / 4,
      );
      lines.push(
        modes.map((m: IMode): ILine => {
          const a: number = m.drive(early);
          const b: number = m.drive(late);
          const slope: number = (b - a) / (length / 2);
          return { start: a - (slope * length) / 4, slope };
        }),
      );
    }
    let first: readonly number[];
    const opening: readonly ILine[] | undefined = lines[0];
    if (opening !== undefined)
      first = opening.map((line: ILine): number => line.start);
    else {
      const acceleration: IAutoMovieVector3 = props.acceleration(props.start);
      first = modes.map((m: IMode): number => m.drive(acceleration));
    }
    // The drive held after `to`: the last line's value at its end.
    const held: readonly number[] =
      lines.length === 0
        ? first
        : lines[lines.length - 1]!.map(
            (line: ILine): number =>
              line.start +
              line.slope *
                (times[times.length - 1]! - times[times.length - 2]!),
          );
    const start: readonly dampedOscillator.IState[] = modes.map(
      (m: IMode, j: number): dampedOscillator.IState =>
        scalar(first[j]! / m.squared, 0),
    );
    const intervals: (readonly IAdvance[])[] = [];
    let state: readonly dampedOscillator.IState[] = start;
    for (let i: number = 0; i < lines.length; ++i) {
      const interval: readonly IAdvance[] = modes.map(
        (m: IMode, j: number): IAdvance =>
          m.prepareAdvance(state[j]!, lines[i]![j]!),
      );
      intervals.push(interval);
      state = interval.map(
        (advance: IAdvance): dampedOscillator.IState =>
          advance(times[i + 1]! - times[i]!),
      );
    }
    const settling: readonly IAdvance[] = modes.map(
      (m: IMode, j: number): IAdvance =>
        m.prepareAdvance(state[j]!, { start: held[j]!, slope: 0 }),
    );
    const last: number = times[times.length - 1]!;
    const locate: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        times.length,
        (index: number): number => times[index]!,
        "next",
      );
    const valuesAt = (t: number): number[] => {
      if (t <= props.start)
        return start.map(({ value }: dampedOscillator.IState): number => value.x);
      if (t >= last)
        return settling.map(
          (advance: IAdvance): number => advance(t - last).value.x,
        );
      const index: number = locate(t);
      return intervals[index]!.map(
        (advance: IAdvance): number => advance(t - times[index]!).value.x,
      );
    };

    const body: ReturnType<typeof prepareBody> = prepareBody();
    return {
      success: true,
      value: {
        sample: (t: number): IAutoMovieMotionSuspension.ISample => {
          const values: number[] = valuesAt(t);
          return body(values[0]!, values[1]!, values[2]!);
        },
      },
    };
  }
}

/*
 * One mode: its squared angular frequency, the oscillator's drive `ω² θ_s` (or
 * `−a_y` for heave) from the chassis acceleration, and its advance from a state
 * under a drive line.
 */
interface IMode {
  squared: number;
  drive: (acceleration: IAutoMovieVector3) => number;
  prepareAdvance: (state: dampedOscillator.IState, line: ILine) => IAdvance;
}

/*
 * The exact state `tau` seconds on.
 */
interface IAdvance {
  (tau: number): dampedOscillator.IState;
}

/*
 * The reason a spring cannot be read, null where it can.
 */
function refuse(name: string, spring: ISpring): string | null {
  return spring.frequency <= 0
    ? `the ${name} frequency ${spring.frequency} Hz is not positive`
    : spring.damping < 0
      ? `the ${name} damping ratio ${spring.damping} is negative`
      : null;
}

interface ISpring {
  frequency: number;
  damping: number;
}

/*
 * One mode: its angular frequency, damping ratio and the oscillator's drive
 * `ω² θ_s` (or `−a_y` for heave) from the chassis acceleration.
 */
interface IMode {
  omega: number;
  zeta: number;
  drive: (acceleration: IAutoMovieVector3) => number;
}

/*
 * A mode's drive over one interval: `start + slope τ`.
 */
interface ILine {
  start: number;
  slope: number;
}

/*
 * A rotational mode whose drive is ω² times its quasi-static angle.
 */
function prepareMode(
  rotation: IAutoMovieMotionSuspension.IRotation,
  quasiStatic: (acceleration: IAutoMovieVector3) => number,
): IMode {
  const omega: number = 2 * Math.PI * rotation.frequency;
  const squared: number = omega * omega;
  return {
    squared,
    drive: (acceleration: IAutoMovieVector3): number =>
      squared * quasiStatic(acceleration),
    prepareAdvance: prepareAdvance(rotation),
  };
}

/*
 * A scalar oscillator state carried on the x component of the shared vector
 * oscillator.
 */
function scalar(value: number, rate: number): dampedOscillator.IState {
  return { value: { x: value, y: 0, z: 0 }, rate: { x: rate, y: 0, z: 0 } };
}

/*
 * The exact state `tau` seconds after `state` under the drive line.
 */
function prepareAdvance(
  spring: ISpring,
): (state: dampedOscillator.IState, line: ILine) => IAdvance {
  const prepareResponse: (
    state: dampedOscillator.IState,
    alpha: IAutoMovieVector3,
    beta: IAutoMovieVector3,
  ) => IAdvance = prepareDampedOscillator(
    2 * Math.PI * spring.frequency,
    spring.damping,
  );
  return (state: dampedOscillator.IState, line: ILine): IAdvance =>
    prepareResponse(
      state,
      { x: line.start, y: 0, z: 0 },
      { x: line.slope, y: 0, z: 0 },
    );
}

/*
 * The body's offset from its pitch and roll in degrees and heave in metres:
 * the heave, and the pitch about `+X` then the roll about `+Z`.
 */
function prepareBody(): (
  pitch: number,
  roll: number,
  heave: number,
) => IAutoMovieMotionSuspension.ISample {
  const rolled: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const pitched: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return (
    pitch: number,
    roll: number,
    heave: number,
  ): IAutoMovieMotionSuspension.ISample => ({
    pitch,
    roll,
    heave,
    offset: {
      translation: { x: 0, y: heave, z: 0 },
      rotation: AutoMovieEngineQuaternion.multiply(rolled(roll), pitched(pitch)),
      scale: { x: 1, y: 1, z: 1 },
    },
  });
}
