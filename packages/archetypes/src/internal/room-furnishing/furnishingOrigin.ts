import type {
  IAutoMovieEnvironmentRelationAt,
  IAutoMovieFurnishingOverride,
} from "@automovie/interface";

/** A stated origin in the room's frame, with the underside on the floor. */
export function furnishingOrigin({
  at,
  heading,
}: IAutoMovieFurnishingOverride): IAutoMovieEnvironmentRelationAt {
  return {
    type: "at",
    at: { x: at.x, z: at.z },
    heading: heading ?? 0,
    elevation: 0,
  };
}
