import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdSpatialInertia } from "./readXpbdSpatialInertia";

/**
 * A body's state with its own spatial inertia about the origin.
 */
export function readXpbdArticulationState(
  body: AutoMovieEngineXpbdBody,
  origin: IAutoMovieVector3,
): AutoMovieEngineXpbdArticulation.IState {
  return {
    body,
    own: readXpbdSpatialInertia(body, origin),
  };
}
