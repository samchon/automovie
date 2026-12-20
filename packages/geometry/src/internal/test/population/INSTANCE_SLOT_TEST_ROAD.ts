import type { IAutoMovieWorldRoute } from "@automovie/interface";

/**
 * Preserve the original three ten-metre route legs: east, north, then west.
 */
export const INSTANCE_SLOT_TEST_ROAD: IAutoMovieWorldRoute = {
  id: "road",
  waypoints: [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 10, z: 10 },
    { x: 0, z: 10 },
  ],
  allowedFormationWidth: 4,
};
