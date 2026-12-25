import type { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";

/** The build of a feeding bottle. The sizes are estimates that an author can state over. */
export const FEEDING_BOTTLE_BUILD: AutoMovieArchetypeFeedingBottle.IBuild = {
  wall: 0.0018,
  neck: 0.6,
  teat: { flange: 0.25, tip: 0.65, bore: 0.55, hole: 0.06 },
  barrelOpacity: 0.6,
};
