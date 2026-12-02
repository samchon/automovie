import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  type IMotionTrajectoryIntervalResult,
  prepareMotionTrajectoryInterval,
} from "./MotionTrajectoryInterval";
import { MotionTrajectoryPolynomial } from "./MotionTrajectoryPolynomial";
import { MotionTrajectoryQuaternion } from "./MotionTrajectoryQuaternion";

/*
 * Numeric trajectory readers constructed outside the integration callback's
 * scope.
 */
export namespace MotionTrajectoryRead {
  /*
   * The completed fixed grid's numeric knots, states and endpoint derivatives.
   */
  export interface IFixed {
    /*
     * Interval start, seconds.
     */
    t0: number;

    /*
     * Interval end, seconds.
     */
    t1: number;

    /*
     * Fixed step, seconds.
     */
    h: number;

    /*
     * The scalar knot times, including the shortened final step.
     */
    times: number[];

    /*
     * The vector states at those knots.
     */
    xs: number[][];

    /*
     * The orientations at those knots; null when absent.
     */
    qs: (IAutoMovieQuaternion | null)[];

    /*
     * The vector and angular rates at those knots.
     */
    ks: IAutoMovieIntegrateMotionTrajectory.IRate[];

    /*
     * Whether the trajectory includes an orientation.
     */
    oriented: boolean;
  }

  /*
   * One accepted adaptive step's numeric continuous extension.
   */
  export interface IDenseStep {
    /*
     * Step start, seconds.
     */
    time: number;

    /*
     * Step duration, seconds.
     */
    h: number;

    /*
     * Vector state at the start.
     */
    x: number[];

    /*
     * Four quartic or five paired-quintic correction coefficients per vector
     * component.
     */
    terms: number[][];

    /*
     * Start orientation, null when absent.
     */
    q: IAutoMovieQuaternion | null;

    /*
     * Four quartic or five paired-quintic body-frame rotation-vector
     * coefficients.
     */
    turns: IAutoMovieVector3[];
  }

  /*
   * Read a completed fixed grid by its original cubic Hermite extension.
   */
  export function prepareFixed(
    props: IFixed,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const { t0, t1, h, times, xs, ks }: IFixed = props;
    const steps: readonly IFixedStep[] = times
      .slice(0, -1)
      .map(
        (start: number, i: number): IFixedStep => ({
          start,
          end: times[i + 1]!,
          span: times[i + 1]! - start,
          x0: xs[i]!,
          x1: xs[i + 1]!,
          d0: ks[i]!.dx,
          d1: ks[i + 1]!.dx,
        }),
      );
    const last: number = steps.length - 1;
    const quaternion: (t: number) => IAutoMovieQuaternion | null =
      MotionTrajectoryQuaternion.prepareFixed(props);
    return {
      start: t0,
      end: t1,
      h,
      times,
      knots: times.length,
      orientation: prepareCopied(quaternion),
      interval: (t: number): IAutoMovieMotionTrajectoryInterval => {
        const held: number = Math.max(t0, Math.min(t1, t));
        const step: IFixedStep =
          steps[Math.min(last, Math.floor((held - t0) / h))]!;
        return {
          start: step.start,
          end: step.end,
          startState: step.x0.slice(),
          endState: step.x1.slice(),
          first: step.d0.slice(),
          last: step.d1.slice(),
        };
      },
      at: prepareOwned((t: number): IAutoMovieIntegrateMotionTrajectory.IState => {
        const held: number = Math.max(t0, Math.min(t1, t));
        const { start, span, x0, x1, d0, d1 }: IFixedStep =
          steps[Math.min(last, Math.floor((held - t0) / h))]!;
        const u: number = (held - start) / span;
        const u2: number = u * u;
        const u3: number = u2 * u;
        const h00: number = 2 * u3 - 3 * u2 + 1;
        const h10: number = u3 - 2 * u2 + u;
        const h01: number = -2 * u3 + 3 * u2;
        const h11: number = u3 - u2;
        const slope0: number = h10 * span;
        const slope1: number = h11 * span;
        return {
          x:
            x0.length === 0
              ? x0
              : x0.map(
                  (v: number, k: number): number =>
                    h00 * v + slope0 * d0[k]! + h01 * x1[k]! + slope1 * d1[k]!,
                ),
          q: quaternion(t),
        };
      }),
    };
  }

  /*
   * Read accepted quartic or paired-quintic DP5(4) continuous extensions.
   */
  export function prepareDense(
    t0: number,
    t1: number,
    h: number,
    steps: readonly IDenseStep[],
    end: IAutoMovieIntegrateMotionTrajectory.IState,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const times: number[] = [
      ...steps.map((s: IDenseStep): number => s.time),
      t1,
    ];
    const locate: (t: number) => IMotionTrajectoryIntervalResult | undefined =
      prepareMotionTrajectoryInterval(t0, t1, steps);
    const quaternion: (t: number) => IAutoMovieQuaternion | null =
      MotionTrajectoryQuaternion.prepareDense(locate, steps, end.q);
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
      start: t0,
      end: t1,
      h,
      times,
      knots: times.length,
      orientation: prepareCopied(quaternion),
      at: prepareOwned((t: number): IAutoMovieIntegrateMotionTrajectory.IState => {
        if (t >= t1) return { x: end.x, q: quaternion(t) };
        const { index, u }: IMotionTrajectoryIntervalResult = locate(t)!;
        const { x, increments }: IDenseReader = readers[index]!;
        return {
          x:
            x.length === 0
              ? x
              : x.map((v: number, c: number): number => v + increments[c]!(u)),
          q: quaternion(t),
        };
      }),
    };
  }

  /*
   * Copy the common numeric quaternion projection at every public boundary.
   */
  function prepareCopied(
    read: (t: number) => IAutoMovieQuaternion | null,
  ): (t: number) => IAutoMovieQuaternion | null {
    return (t: number): IAutoMovieQuaternion | null => {
      const q: IAutoMovieQuaternion | null = read(t);
      return q === null ? null : { ...q };
    };
  }

  /*
   * Copy both mutable blocks of a state at the public read boundary, so no
   * borrowed numeric record escapes.
   */
  function prepareOwned(
    read: (t: number) => IAutoMovieIntegrateMotionTrajectory.IState,
  ): (t: number) => IAutoMovieIntegrateMotionTrajectory.IState {
    return (t: number): IAutoMovieIntegrateMotionTrajectory.IState => {
      const value: IAutoMovieIntegrateMotionTrajectory.IState = read(t);
      return { x: [...value.x], q: value.q === null ? null : { ...value.q } };
    };
  }

  /*
   * One accepted step's start vector and the readers of its increments.
   */
  interface IDenseReader {
    /*
     * The vector state at its start.
     */
    x: number[];

    /*
     * Each component's increment at a fraction of the step.
     */
    increments: readonly ((u: number) => number)[];
  }

  /*
   * One interval of a fixed grid.
   */
  interface IFixedStep {
    /*
     * Its first second.
     */
    start: number;

    /*
     * The second it ends at.
     */
    end: number;

    /*
     * Its length, seconds.
     */
    span: number;

    /*
     * The vector state at its start.
     */
    x0: number[];

    /*
     * The vector state at its end.
     */
    x1: number[];

    /*
     * The vector rate at its start.
     */
    d0: readonly number[];

    /*
     * The vector rate at its end.
     */
    d1: readonly number[];
  }
}
