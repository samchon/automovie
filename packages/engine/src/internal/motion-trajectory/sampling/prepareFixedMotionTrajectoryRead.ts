import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { copyMotionTrajectoryQuaternion } from "./copyMotionTrajectoryQuaternion";
import type { IMotionTrajectoryFixed } from "./IMotionTrajectoryFixed";
import type { IMotionTrajectoryFixedSamples } from "./IMotionTrajectoryFixedSamples";
import type { IMotionTrajectoryFixedStep } from "./IMotionTrajectoryFixedStep";
import { prepareFixedMotionTrajectoryQuaternion } from "./prepareFixedMotionTrajectoryQuaternion";
import { prepareFixedMotionTrajectoryVector } from "./prepareFixedMotionTrajectoryVector";
import { prepareUniformMotionTrajectorySegment } from "./prepareUniformMotionTrajectorySegment";

/** Read a completed fixed grid through cubic Hermite interpolation. */
export function prepareFixedMotionTrajectoryRead(
  props: IMotionTrajectoryFixedSamples,
): IMotionTrajectoryFixed {
  const { start, end, h, times, xs, qs, ks, oriented }: IMotionTrajectoryFixedSamples = props;
  const width: number = xs[0]!.length;
  const steps: readonly IMotionTrajectoryFixedStep[] = times.slice(0, -1).map(
    (time: number, index: number): IMotionTrajectoryFixedStep => {
      const next: number = times[index + 1]!;
      const data: IAutoMovieMotionTrajectoryInterval = {
        start: time,
        end: next,
        startState: xs[index]!,
        endState: xs[index + 1]!,
        first: ks[index]!.dx,
        last: ks[index + 1]!.dx,
      };
      return {
        data,
        at: prepareFixedMotionTrajectoryVector(data),
        orientation: oriented
          ? prepareFixedMotionTrajectoryQuaternion({
              start: time,
              end: next,
              from: qs[index]!,
              to: qs[index + 1]!,
              first: ks[index]!.w!,
              last: ks[index + 1]!.w!,
            })
          : undefined,
      };
    },
  );
  const locate: (t: number) => number = prepareUniformMotionTrajectorySegment(
    start,
    h,
    times,
  );
  return {
    start,
    end,
    h,
    times,
    knots: times.length,
    orientation: oriented
      ? (t: number): IAutoMovieQuaternion | null =>
          copyMotionTrajectoryQuaternion(steps[locate(t)]!.orientation!(t))
      : (): null => null,
    interval: (t: number): IAutoMovieMotionTrajectoryInterval => {
      const { start, end, startState, endState, first, last } =
        steps[locate(t)]!.data;
      return {
        start,
        end,
        startState: startState.slice(),
        endState: endState.slice(),
        first: first.slice(),
        last: last.slice(),
      };
    },
    at: (t: number): IAutoMovieIntegrateMotionTrajectory.IState => {
      const step: IMotionTrajectoryFixedStep = steps[locate(t)]!;
      return {
        x: step.at(t, 0, width),
        q: copyMotionTrajectoryQuaternion(step.orientation?.(t) ?? null),
      };
    },
    slice:
      (offset: number, count: number): ((t: number) => number[]) =>
      (t: number): number[] =>
        steps[locate(t)]!.at(t, offset, count),
  };
}
