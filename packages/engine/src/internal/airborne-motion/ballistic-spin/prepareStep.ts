import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionBallistic } from "../../../motion/AutoMovieEngineMotionBallistic";
import type { IMagnusStep } from "./IMagnusStep";

/** Prepare the position Hermite and its derivative from the same two knots. */
export function prepareStep(
  start: number,
  width: number,
  first: AutoMovieEngineMotionBallistic.IState,
  last: AutoMovieEngineMotionBallistic.IState,
): IMagnusStep {
  const slope: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(last.position, first.position),
    1 / width,
  );
  const cubic: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.add(first.velocity, last.velocity),
    AutoMovieEngineVector3.scale(slope, 2),
  );
  return {
    start,
    width,
    origin: first.position,
    velocity: first.velocity,
    terminal: last,
    cubic,
    quadratic: AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.subtract(slope, first.velocity),
      cubic,
    ),
  };
}
