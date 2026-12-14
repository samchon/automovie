import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdArticulation } from "../../physics/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/AutoMovieCoreXpbdBody";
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
