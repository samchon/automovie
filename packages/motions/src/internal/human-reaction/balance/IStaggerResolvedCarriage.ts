import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IStaggerResolvedSeeds } from "./IStaggerResolvedSeeds";

/**
 * A sample's let-out of each arm and the seeds of its fits.
 */
export type IStaggerResolvedCarriage = {
  need: Record<AutoMovieHumanSide, number>;
  seeds: IStaggerResolvedSeeds;
};
