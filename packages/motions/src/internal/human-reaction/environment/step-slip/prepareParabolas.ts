import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../reference-frames/ZERO";
import type { ISlideTranslation } from "./ISlideTranslation";
import type { ISlideTurn } from "./ISlideTurn";

/** Keep the constant acceleration on each side of a possible uphill turn. */
export function prepareParabolas(
  root: IAutoMovieVector3,
  duration: number,
  entryVelocity: IAutoMovieVector3,
  delta: IAutoMovieVector3,
  turn?: ISlideTurn,
): ISlideTranslation {
  const times: number[] = [0];
  const coefficients: number[] = [];
  if (turn === undefined) append(root, duration, entryVelocity, delta);
  else {
    append(root, turn.time, entryVelocity, turn.delta);
    times.push(turn.time);
    if (turn.time < duration)
      append(
        AutoMovieEngineVector3.add(root, turn.delta), duration - turn.time, ZERO,
        AutoMovieEngineVector3.subtract(delta, turn.delta),
      );
  }
  if (turn?.time !== duration) times.push(duration);
  return {
    position: { times, width: 3, degree: 3, coefficients },
    ...(turn === undefined ? {} : { turn: turn.time }),
  };

  function append(
    origin: IAutoMovieVector3,
    span: number,
    rate: IAutoMovieVector3,
    travel: IAutoMovieVector3,
  ): void {
    // For constant acceleration, travel/span is the opening rate plus half
    // the acceleration times the span. The held Engine exit supplies travel.
    const mean: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      travel,
      1 / span,
    );
    for (const axis of ["x", "y", "z"] as const)
      coefficients.push(origin[axis], rate[axis], (mean[axis] - rate[axis]) / span, 0);
  }
}
