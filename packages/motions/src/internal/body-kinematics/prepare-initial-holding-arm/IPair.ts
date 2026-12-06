import { AutoMovieEnginePhysics } from "@automovie/engine";

/**
 * One reading of the holding arm at an abduction: the forearm's or the hand's
 * nearest contact with the rest of the body, the shoulder and the hips.
 */
export interface IPair {
  first: number;
  second: number;
  contact: ReturnType<typeof AutoMovieEnginePhysics.prepareShapePairContact>;
}
