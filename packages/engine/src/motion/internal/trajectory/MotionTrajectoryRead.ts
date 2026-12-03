import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";
import { prepareMotionTrajectoryInterval } from "./prepareMotionTrajectoryInterval";
import { MotionTrajectoryPolynomial } from "./MotionTrajectoryPolynomial";
import { MotionTrajectoryQuaternion } from "./MotionTrajectoryQuaternion";

/** Prepare playback from retained numeric integration data. */
export namespace MotionTrajectoryRead {
  /** The completed fixed grid's knots, states and endpoint derivatives. */
  export interface IFixed {
    /** First second on the integration clock. */
    start: number;

    /** Final second, including an early event stop. */
    end: number;

    /** Nominal step in seconds. */
    h: number;

    /** Retained knot times in seconds. */
    times: number[];

    /** Vector states at the knots. */
    xs: number[][];

    /** Orientations at the knots, or null for a vector-only trajectory. */
    qs: (IAutoMovieQuaternion | null)[];

    /** Vector and body-frame angular rates at the knots. */
    ks: IAutoMovieIntegrateMotionTrajectory.IRate[];

    /** Whether the trajectory includes an orientation. */
    oriented: boolean;
  }

  /** One accepted adaptive step's continuous extension. */
  export interface IDenseStep {
    /** Start second. */
    time: number;

    /** Step duration in seconds. */
    h: number;

    /** Vector state at the start. */
    x: number[];

    /** Four quartic or five paired-quintic coefficients per vector component. */
    terms: number[][];

    /** Start orientation, or null for a vector-only trajectory. */
    q: IAutoMovieQuaternion | null;

    /** Four quartic or five paired-quintic body rotation-vector coefficients. */
    turns: IAutoMovieVector3[];
  }

  /** Read a completed fixed grid through cubic Hermite interpolation. */
  export function prepareFixed(
    props: IFixed,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const { start, end, h, times, xs, qs, ks, oriented }: IFixed = props;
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
            ? MotionTrajectoryQuaternion.prepareFixed({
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
            copyQuaternion(steps[locate(t)]!.orientation!(t))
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
          q: copyQuaternion(step.orientation?.(t) ?? null),
        };
      },
    };
  }

  /** Read the accepted quartic or paired-quintic DP5(4) extensions. */
  export function prepareDense(
    start: number,
    end: number,
    h: number,
    steps: readonly IDenseStep[],
    final: IAutoMovieIntegrateMotionTrajectory.IState,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const times: number[] = [...steps.map((s: IDenseStep): number => s.time), end];
    const locate: (t: number) => prepareMotionTrajectoryInterval.IMotionTrajectoryIntervalResult | undefined =
      prepareMotionTrajectoryInterval(start, end, steps);
    const quaternion: ReturnType<typeof MotionTrajectoryQuaternion.prepareDense> =
      MotionTrajectoryQuaternion.prepareDense(steps, final.q);
    const readers: readonly IDenseReader[] = steps.map(
      (s: IDenseStep): IDenseReader => ({
        x: s.x,
        increments: s.terms.map(
          (term: number[]): ((u: number) => number) =>
            MotionTrajectoryPolynomial.prepareValue(
              term[0]!,
              term[1]!,
              term[2]!,
              term[3]!,
              term[4],
            ),
        ),
      }),
    );
    return {
      start,
      end,
      h,
      times,
      knots: times.length,
      orientation: (t: number): IAutoMovieQuaternion | null =>
        copyQuaternion(quaternion(locate(t))),
      at: (t: number): IAutoMovieIntegrateMotionTrajectory.IState => {
        if (t >= end) return { x: final.x.slice(), q: copyQuaternion(final.q) };
        const located: prepareMotionTrajectoryInterval.IMotionTrajectoryIntervalResult = locate(t)!;
        const { index, u }: prepareMotionTrajectoryInterval.IMotionTrajectoryIntervalResult = located;
        const { x, increments }: IDenseReader = readers[index]!;
        return {
          x: x.map((v: number, c: number): number => v + increments[c]!(u)),
          q: copyQuaternion(quaternion(located)),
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

  /** Copy a quaternion at the public read boundary. */
  function copyQuaternion(
    q: IAutoMovieQuaternion | null,
  ): IAutoMovieQuaternion | null {
    return q === null ? null : { ...q };
  }

  /** Start vector and prepared increment readers of an adaptive step. */
  interface IDenseReader {
    x: number[];
    increments: readonly ((u: number) => number)[];
  }

  /** A retained fixed interval and its prepared readers. */
  interface IFixedStep {
    data: IAutoMovieMotionTrajectoryInterval;
    at: (t: number) => number[];
    orientation?: (t: number) => IAutoMovieQuaternion | null;
  }
}
