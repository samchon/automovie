import type { IAutoMovieSolidCycle } from "@automovie/interface";

/** The trim nearest a crossing, and the crossing's foot on it. */
export interface ISolidClipPlaceBest {
  cycle: IAutoMovieSolidCycle.ICycle;
  foot: IAutoMovieSolidCycle.IFoot;
}
