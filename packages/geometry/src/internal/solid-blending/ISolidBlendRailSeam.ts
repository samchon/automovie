import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";


/** The two directions of a seam, from the owner and from the strip. */
export interface ISolidBlendRailSeam {
  owner: IAutoMovieSolidCycle.IExact;
  band: IAutoMovieSolidCycle.IExact;
}
