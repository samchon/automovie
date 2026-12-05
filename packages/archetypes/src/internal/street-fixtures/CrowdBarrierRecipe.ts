import type { AutoMovieArchetypeCrowdBarrier } from "../../architecture/AutoMovieArchetypeCrowdBarrier";

/*
 * The recipe values AutoMovieArchetypeCrowdBarrier publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** The estimated feet, bottom-rail height and picket diameter, metres. */
const ESTIMATES: Readonly<AutoMovieArchetypeCrowdBarrier.IEstimates> =
  {
    foot: 0.6,
    bottomRail: 0.15,
    picket: 0.016,
  };

export const CrowdBarrierRecipe = {
  ESTIMATES,
} as const;
