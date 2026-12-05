import type { IAutoMovieCrowdAgent } from "@automovie/interface";

/*
 * Admission, footprint distances and interval search for passage conflicts.
 */
/**
 * Where a steering obstacle stands at a second: its world position and its yaw
 * in degrees.
 */
export type IPassageSearchObstaclePlacement = ReturnType<
  NonNullable<IAutoMovieCrowdAgent.IObstacle["motion"]>
>;
