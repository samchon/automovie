import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";
import { departPose } from "./departPose";
import { movePose } from "./movePose";
import { turnNearer } from "./turnNearer";

/**
 * The pose at which a solve begins, within all ranges.
 *
 * A stated freedom begins at its value in `near`, whatever the guess says. The others begin at
 * the guess, or at `near` without one.
 */
export function beginPose(problem: IPoseProblem): IAutoMovieResolvedPose {
  const { props: { near, guess }, freedoms } = problem;
  if (guess === null)
    return movePose(problem, near, new Float64Array(freedoms.length));
  const whole: IAutoMovieResolvedPose = {
    bodies: near.bodies.map(
      (one) => guess.bodies.find(({ body }) => body === one.body) ?? one,
    ),
  };
  const away: Float64Array = departPose(problem, turnNearer(problem, whole), near);
  return movePose(
    problem,
    near,
    away.map(
      (change: number, unknown: number): number => (freedoms[unknown]!.habit
        ? change
        : 0),
    ),
  );
}
