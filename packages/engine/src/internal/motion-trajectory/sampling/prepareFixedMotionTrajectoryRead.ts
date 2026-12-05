import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { copyMotionTrajectoryQuaternion } from "./copyMotionTrajectoryQuaternion";
import type { IMotionTrajectoryFixedSamples } from "./IMotionTrajectoryFixedSamples";
import { prepareFixedMotionTrajectoryQuaternion } from "./prepareFixedMotionTrajectoryQuaternion";
import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

/** Read a completed fixed grid through cubic Hermite interpolation. */
export function prepareFixedMotionTrajectoryRead(
  props: IMotionTrajectoryFixedSamples,
): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
  const { start, end, h, times, xs, qs, ks, oriented }: IMotionTrajectoryFixedSamples = props;
  const steps: readonly IFixedStep[] = times.slice(0, -1).map(
    (time: number, index: number): IFixedStep => {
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
        at: prepareFixedVector(data),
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
  // Godot Span<T>::bisect with p_before=false passes equal keys:
  // https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/core/templates/span.h#L198
  const locate: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      times.length,
      (index: number): number => steps[index]!.data.start,
      "next",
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
      const step: IFixedStep = steps[locate(t)]!;
      return {
        x: step.at(t),
        q: copyMotionTrajectoryQuaternion(step.orientation?.(t) ?? null),
      };
    },
  };
}

/** Stage the Hermite coefficients using the retained interval's seconds. */
function prepareFixedVector(
  interval: IAutoMovieMotionTrajectoryInterval,
): (t: number) => number[] {
  const { start, end, startState, endState, first, last } = interval;
  if (startState.length === 0) return (): number[] => [];
  const duration: number = end - start;
  // A finite weighted tangent can still overflow before its weight is applied.
  const rateLimit: number | undefined =
    duration <= 1 ? undefined : Number.MAX_VALUE / duration;
  const scaled: boolean =
    rateLimit === undefined ||
    (!first.some((rate: number): boolean => Math.abs(rate) >= rateLimit) &&
      !last.some((rate: number): boolean => Math.abs(rate) >= rateLimit));
  const outgoing: readonly number[] = scaled
    ? first.map((rate: number): number => duration * rate)
    : first;
  const incoming: readonly number[] = scaled
    ? last.map((rate: number): number => duration * rate)
    : last;
  return (t: number): number[] => {
    if (t >= end) return endState.slice();
    if (t <= start) return startState.slice();
    const u: number = (t - start) / duration;
    const v: number = 1 - u;
    const u2: number = u * u;
    const v2: number = v * v;
    const twice: number = 2 * u;
    // Factor the Hermite basis used by Godot's glTF interpolator (MIT).
    // https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/gltf/gltf_document.cpp#L4986
    const h00: number = v2 * (1 + twice);
    const h01: number = u2 * (3 - twice);
    let h10: number = u * v2;
    let h11: number = -u2 * v;
    if (!scaled) {
      h10 *= duration;
      h11 *= duration;
    }
    return startState.map(
      (value: number, index: number): number =>
        h00 * value +
        h10 * outgoing[index]! +
        h01 * endState[index]! +
        h11 * incoming[index]!,
    );
  };
}

/** A retained fixed interval and its prepared readers. */
interface IFixedStep {
  data: IAutoMovieMotionTrajectoryInterval;
  at: (t: number) => number[];
  orientation?: (t: number) => IAutoMovieQuaternion | null;
}
