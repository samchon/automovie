import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";
import { departPose } from "./departPose";
import { movePose } from "./movePose";
import { turnNearer } from "./turnNearer";

/**
 * The pose at which a solve begins, within all ranges.
 *
 * A stated freedom begins at its value in `near`, whatever the guess says. The others begin at
 * the guess, or at `near` without one. An answer that this question had before is no guess, so all of
 * them begin there, and what they depart from stays `near`.
 */
export function beginPose(problem: IPoseProblem): IAutoMovieResolvedPose {
  const { props: { near, guess, former }, freedoms } = problem;
  const wholeOf = (pose: IAutoMovieResolvedPose): IAutoMovieResolvedPose => ({
    bodies: near.bodies.map(
      (one) => pose.bodies.find(({ body }) => body === one.body) ?? one,
    ),
  });
  if (former !== undefined)
    return movePose(problem, near, departPose(problem, wholeOf(former), near));
  if (guess === null)
    return movePose(problem, near, new Float64Array(freedoms.length));
  const away: Float64Array = departPose(
    problem,
    turnNearer(problem, wholeOf(guess)),
    near,
  );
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
