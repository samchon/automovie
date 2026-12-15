import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { readXpbdSpatialInertia } from "./readXpbdSpatialInertia";

/**
 * A body's state with its own spatial inertia about the origin.
 */
export function readXpbdArticulationState(
  body: AutoMovieCoreXpbdBody,
  origin: IAutoMovieVector3,
): AutoMovieCoreXpbdArticulation.IState {
  return {
    body,
    own: readXpbdSpatialInertia(body, origin),
  };
}
