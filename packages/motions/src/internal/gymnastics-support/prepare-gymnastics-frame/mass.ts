import type { IAutoMovieMotionHumanBody, IAutoMovieResolveCenterOfMass, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Query } from "./Query";
import { preparePlacement } from "./preparePlacement";

/**
 * Bind only the mass-bearing bones for a query that does not test landing.
 */
export function mass(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
): (...query: Query) => IAutoMovieMotionHumanPosture {
  const place: ReturnType<typeof preparePlacement> = preparePlacement(
    body,
    model,
    false,
  );
  return (...query: Query): IAutoMovieMotionHumanPosture =>
    place(...query).posture;
}
