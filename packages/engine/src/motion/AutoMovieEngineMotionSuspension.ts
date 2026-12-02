import type {
  IAutoMovieMotionSuspension,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import {
  type dampedOscillator,
  prepareDampedOscillator,
} from "./internal/secondary/dampedOscillator";

/**
 * Read a sprung body's offset in its chassis frame.
 */
export namespace AutoMovieEngineMotionSuspension {
  /** The longest default knot spacing, seconds. */
  export const STEP: number = 1 / 240;

  /**
   * Prepare the response to chassis-local acceleration in metres per second squared.
   *
   * Pitch about chassis +X responds nose down to braking along −Z.
   * Roll about +Z responds to acceleration along +X. The static angle is
   * the corresponding gradient times acceleration in g (Milliken and
   * Milliken, Race Car Vehicle Dynamics, 1995, ch. 18).
   * Upward chassis acceleration `a_y` produces steady heave `−a_y / ω²`
   * metres along +Y, where `ω` is the heave angular frequency.
   *
   * The drive line through each interval's quarter and three-quarter samples
   * is solved by the exact triangle-hold response (Franklin, Powell and
   * Workman, Digital Control of Dynamic Systems, 1998, ch. 6).
   * A break splits the drive while displacement and velocity stay continuous.
   * Before `start` the body holds the first line's settled value at `start`.
   * After `end` it responds to the last line's value at `end` held constant.
   * A zero-width interval holds the settled value at that second.
   *
   * @param props Chassis acceleration, modes and interval on the same local
   *   clock, in seconds.
   * @returns A body sampled on that clock, or a refusal for an invalid
   *   interval, knot step or mode.
   */
  export function prepare(
    props: IAutoMovieMotionSuspension.IProps,
  ): IAutoMovieMotionSuspension.ISuccess | IAutoMovieMotionSuspension.IFailure {
    const { start, end } = props;
    const step: number = props.step ?? STEP;
    if (end < start)
      return {
        success: false,
        reason: `the interval ends at ${end} s before it starts at ${start} s`,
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
      prepareMode(
        props.pitch,
        (a: IAutoMovieVector3): number => a.z,
        -props.pitch.gradient,
      ),
      prepareMode(
        props.roll,
        (a: IAutoMovieVector3): number => a.x,
        props.roll.gradient,
      ),
      prepareMode(props.heave, (a: IAutoMovieVector3): number => a.y),
    ];
    const body: ReturnType<typeof prepareBody> = prepareBody();
    if (start === end) {
      const acceleration: IAutoMovieVector3 = props.acceleration(start);
      const [pitch, roll, heave] = modes.map(
        (mode: IMode): number => mode.drive(acceleration) / mode.squared,
      );
      return {
        success: true,
        value: { sample: prepareHold(body(pitch!, roll!, heave!)) },
      };
    }
    const advances: IPrepareAdvance[] = modes.map(
      (mode: IMode): IPrepareAdvance =>
        prepareAdvance(mode.omega, mode.damping),
    );

    const knots: number[] = [start, end];
    for (let k: number = 1; start + k * step < end; ++k)
      knots.push(start + k * step);
    for (const time of props.breaks ?? [])
      if (time > start && time < end) knots.push(time);
    knots.sort((a: number, b: number): number => a - b);
    const times: number[] = knots.filter(
      (time: number, i: number): boolean => i === 0 || time !== knots[i - 1],
    );

    function driveLine(time: number, duration: number): ILine[] {
      const early: IAutoMovieVector3 = props.acceleration(
        time + duration / 4,
      );
      const late: IAutoMovieVector3 = props.acceleration(
        time + (3 * duration) / 4,
      );
      return modes.map((mode: IMode): ILine => {
        const a: number = mode.drive(early);
        const b: number = mode.drive(late);
        const slope: number = (b - a) / (duration / 2);
        return { start: a - (slope * duration) / 4, slope };
      });
    }
    let duration: number = times[1]! - start;
    let line: readonly ILine[] = driveLine(start, duration);
    let state: readonly dampedOscillator.IState[] = modes.map(
      (mode: IMode, index: number): dampedOscillator.IState =>
        scalar(line[index]!.start / mode.squared, 0),
    );
    const opening: () => IAutoMovieMotionSuspension.ISample = prepareHold(
      body(state[0]!.value.x, state[1]!.value.x, state[2]!.value.x),
    );
    const intervals: ISample[] = [];
    for (let i: number = 0; i + 1 < times.length; ++i) {
      if (i !== 0) {
        duration = times[i + 1]! - times[i]!;
        line = driveLine(times[i]!, duration);
      }
      const interval: readonly IAdvance[] = advances.map(
        (advance: IPrepareAdvance, j: number): IAdvance =>
          advance(state[j]!, line[j]!),
      );
      intervals.push(prepareSample(body, interval));
      state = interval.map(
        (advance: IAdvance): dampedOscillator.IState => advance(duration),
      );
    }
    const settling: readonly IAdvance[] = advances.map(
      (advance: IPrepareAdvance, j: number): IAdvance =>
        advance(state[j]!, {
          start: line[j]!.start + line[j]!.slope * duration,
          slope: 0,
        }),
    );
    const after: ISample = prepareSample(body, settling);
    const locate: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        times.length,
        (index: number): number => times[index]!,
        "next",
      );
    return {
      success: true,
      value: {
        sample: (t: number): IAutoMovieMotionSuspension.ISample => {
          if (t <= start) return opening();
          if (t >= end) return after(t - end);
          const index: number = locate(t);
          return intervals[index]!(t - times[index]!);
        },
      },
    };
  }
}

/*
 * One mode's angular frequency, damping and chassis drive conversion.
 */
interface IMode {
  omega: number;
  squared: number;
  damping: number;
  drive: (acceleration: IAutoMovieVector3) => number;
}

/*
 * The exact state at seconds from the interval start.
 */
type IAdvance = (t: number) => dampedOscillator.IState;

type IPrepareAdvance = (
  state: dampedOscillator.IState,
  line: ILine,
) => IAdvance;

type ISample = (t: number) => IAutoMovieMotionSuspension.ISample;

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
 * A mode's drive over one interval: `start + slope τ`.
 */
interface ILine {
  start: number;
  slope: number;
}

/*
 * One mode with its fixed frequency and drive conversion.
 */
function prepareMode(
  spring: ISpring,
  component: (a: IAutoMovieVector3) => number,
  gradient?: number,
): IMode {
  const omega: number = 2 * Math.PI * spring.frequency;
  const squared: number = omega * omega;
  const gain: number =
    gradient === undefined
      ? -1
      : squared * (gradient / AutoMovieEngineGravity.STANDARD);
  return {
    omega,
    squared,
    damping: spring.damping,
    drive: (a: IAutoMovieVector3): number => gain * component(a),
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
 * Bind the initial state and drive line to an elapsed-seconds reader.
 */
function prepareAdvance(
  omega: number,
  damping: number,
): IPrepareAdvance {
  const prepareResponse: (
    state: dampedOscillator.IState,
    alpha: IAutoMovieVector3,
    beta: IAutoMovieVector3,
  ) => IAdvance = prepareDampedOscillator(omega, damping);
  return (state: dampedOscillator.IState, line: ILine): IAdvance =>
    prepareResponse(
      state,
      { x: line.start, y: 0, z: 0 },
      { x: line.slope, y: 0, z: 0 },
    );
}

/** Read an interval's chassis-local response at elapsed seconds. */
function prepareSample(
  body: ReturnType<typeof prepareBody>,
  advances: readonly IAdvance[],
): ISample {
  const [pitch, roll, heave] = advances;
  return (t: number): IAutoMovieMotionSuspension.ISample =>
    body(pitch!(t).value.x, roll!(t).value.x, heave!(t).value.x);
}

/** Return a fresh copy of a fixed chassis-local offset with each read. */
function prepareHold(
  sample: IAutoMovieMotionSuspension.ISample,
): () => IAutoMovieMotionSuspension.ISample {
  const { pitch, roll, heave, offset } = sample;
  return (): IAutoMovieMotionSuspension.ISample => ({
    pitch,
    roll,
    heave,
    offset: {
      translation: { ...offset.translation },
      rotation: { ...offset.rotation },
      scale: { ...offset.scale },
    },
  });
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
