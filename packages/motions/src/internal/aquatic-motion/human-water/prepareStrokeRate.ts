import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStrokeKnot } from "./IStrokeKnot";
import type { IStrokeSpan } from "./IStrokeSpan";

/** Bind the fixed drag and velocity endpoints before reading the trajectory rate. */
export function prepareStrokeRate(
  times: readonly number[],
  knots: readonly (readonly IStrokeKnot[])[],
  direction: IAutoMovieVector3,
): IAutoMovieIntegrateMotionTrajectory.IProps["f"] {
  const spans: readonly (readonly IStrokeSpan[])[] = knots
    .slice(0, -1)
    .map((first: readonly IStrokeKnot[], k: number): readonly IStrokeSpan[] =>
      first.map((knot: IStrokeKnot, i: number): IStrokeSpan => {
        const next: IStrokeKnot = knots[k + 1]![i]!;
        return {
          first: knot,
          delta: {
            velocity: AutoMovieCoreVector3.subtract(
              next.velocity,
              knot.velocity,
            ),
            resistance: next.resistance - knot.resistance,
          },
        };
      }),
    );
  const inverseSpans: readonly number[] = times
    .slice(0, -1)
    .map((time: number, k: number): number => 1 / (times[k + 1]! - time));
  const locate: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      times.length,
      (k: number): number => times[k]!,
      "next",
    );
  return (
    t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate => {
    const k: number = locate(t);
    const u: number = (t - times[k]!) * inverseSpans[k]!;
    const speed: number = x[1]!;
    const travel: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      direction,
      speed,
    );
    let acceleration: number = 0;
    for (const { first, delta } of spans[k]!) {
      const relative: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        travel,
        AutoMovieCoreVector3.add(
          first.velocity,
          AutoMovieCoreVector3.scale(delta.velocity, u),
        ),
      );
      acceleration -=
        (first.resistance + delta.resistance * u) *
        AutoMovieCoreVector3.length(relative) *
        AutoMovieCoreVector3.dot(relative, direction);
    }
    return { dx: [speed, acceleration] };
  };
}
