import type { IAutoMovieTransform } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { rideMovingWalkway } from "../rideMovingWalkway";
import { AutoMovieArchetypeMovingWalkway } from "../../../architecture/AutoMovieArchetypeMovingWalkway";

/**
 * A moving walkway's band running at a constant speed, read on the ride's
 * clock: at second 0 the band model (`AutoMovieArchetypeMovingWalkway.belt`)
 * lies on the walkway.
 */
export function rideMovingWalkwayArchetype(
  walkway: AutoMovieArchetype<
    AutoMovieArchetypeMovingWalkway.Affordance,
    AutoMovieArchetypeMovingWalkway.Dimension
  >,
  placement: IAutoMovieTransform,
  ride: AutoMovieArchetypeMovingWalkway.IRideParams,
): AutoMovieArchetypeMovingWalkway.IRideResult {
  return rideMovingWalkway(
    walkway,
    placement,
    ride,
    AutoMovieArchetypeMovingWalkway.RAIL_OFFSET,
  );
}
