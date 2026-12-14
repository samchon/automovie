import type { IAutoMovieSolidCycle } from "@automovie/interface";

/** The two directions of a seam, from the owner and from the strip. */
export interface ISolidBlendRailSeam {
  owner: IAutoMovieSolidCycle.IExact;
  band: IAutoMovieSolidCycle.IExact;
}
