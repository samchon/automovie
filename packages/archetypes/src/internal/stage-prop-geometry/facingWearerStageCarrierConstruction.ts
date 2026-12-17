import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Turn a wear site at the given metres x, y, z toward the actor.
 */
export function facingWearerStageCarrierConstruction(
  at: IAutoMovieVector3,
): IAutoMovieTransform {
  return AutoMovieArchetypeFrame.facing(
    at,
    AutoMovieCoreVector3.create(-1, 0, 0),
    AutoMovieCoreVector3.create(0, 0, 1),
  );
}
