import type { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";

/** The build of a feeding bottle. All of it is authored: none was measured. */
export const FEEDING_BOTTLE_BUILD: AutoMovieArchetypeFeedingBottle.IBuild = {
  wall: 0.0018,
  neck: 0.6,
  teat: { flange: 0.25, tip: 0.65, bore: 0.55, hole: 0.06 },
  barrelColor: "#f4f1ea",
  barrelOpacity: 0.6,
  milkColor: "#fffdf6",
  teatColor: "#e2b07a",
};
