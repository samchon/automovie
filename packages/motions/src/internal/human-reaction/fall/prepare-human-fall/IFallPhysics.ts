import type { IAutoMovieMotionHumanFlight } from "@automovie/interface";

/** What a fall's path reads of its declaration: the exit, the air and the landing. */
export type IFallPhysics = Pick<
  IAutoMovieMotionHumanFlight.IFall<string>,
  "velocity" | "drag" | "canopy" | "land"
>;
