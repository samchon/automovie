import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";


/*
 * One side's exact cycle reader, absent where the cycle reads its chord.
 */
export interface IConstructionSplitRealizeEnd {
  exact?: IAutoMovieSolidCycle.IExact;
}
