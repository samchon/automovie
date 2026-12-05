import type { IAutoMovieMotionSuspension, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import type { IState as IDampedOscillatorState } from "../secondary-motion/damped-oscillator/IState";

import { AutoMovieEngineMotionSuspension } from "../../motion/AutoMovieEngineMotionSuspension";
import { refuse } from "./refuse";
import type { IMode } from "./IMode";
import { prepareMode } from "./prepareMode";
import { prepareBody } from "./prepareBody";
import { prepareHold } from "./prepareHold";
import type { IPrepareAdvance } from "./IPrepareAdvance";
import { prepareAdvance } from "./prepareAdvance";
import type { ILine } from "./ILine";
import { scalar } from "./scalar";
import type { ISample as ISampleInternal } from "./ISample";
import type { IAdvance } from "./IAdvance";
import { prepareSample } from "./prepareSample";

/**
 * Prepare the response to chassis-local acceleration in metres per second squared.
 */
export function suspensionPrepare(
  props: IAutoMovieMotionSuspension.IProps,
): IAutoMovieMotionSuspension.ISuccess | IAutoMovieMotionSuspension.IFailure {
  const { start, end } = props;
  const step: number = props.step ?? AutoMovieEngineMotionSuspension.STEP;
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
    const early: IAutoMovieVector3 = props.acceleration(time + duration / 4);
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
  let state: readonly IDampedOscillatorState[] = modes.map(
    (mode: IMode, index: number): IDampedOscillatorState =>
      scalar(line[index]!.start / mode.squared, 0),
  );
  const opening: () => IAutoMovieMotionSuspension.ISample = prepareHold(
    body(state[0]!.value.x, state[1]!.value.x, state[2]!.value.x),
  );
  const intervals: ISampleInternal[] = [];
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
      (advance: IAdvance): IDampedOscillatorState => advance(duration),
    );
  }
  const settling: readonly IAdvance[] = advances.map(
    (advance: IPrepareAdvance, j: number): IAdvance =>
      advance(state[j]!, {
        start: line[j]!.start + line[j]!.slope * duration,
        slope: 0,
      }),
  );
  const after: ISampleInternal = prepareSample(body, settling);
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
