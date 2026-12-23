import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";


/** The trim nearest a crossing, and the crossing's foot on it. */
export interface ISolidClipPlaceBest {
  cycle: IAutoMovieSolidCycle.ICycle;
  foot: IAutoMovieSolidCycle.IFoot;
}
