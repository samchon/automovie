import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionBallistic } from "../../../motion/trajectory/AutoMovieCoreMotionBallistic";
import type { IMagnusStep } from "./IMagnusStep";

/** Prepare the position Hermite and its derivative from the same two knots. */
export function prepareStep(
  start: number,
  width: number,
  first: AutoMovieCoreMotionBallistic.IState,
  last: AutoMovieCoreMotionBallistic.IState,
): IMagnusStep {
  const slope: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    AutoMovieCoreVector3.subtract(last.position, first.position),
    1 / width,
  );
  const cubic: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    AutoMovieCoreVector3.add(first.velocity, last.velocity),
    AutoMovieCoreVector3.scale(slope, 2),
  );
  return {
    start,
    width,
    origin: first.position,
    velocity: first.velocity,
    terminal: last,
    cubic,
    quadratic: AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.subtract(slope, first.velocity),
      cubic,
    ),
  };
}
