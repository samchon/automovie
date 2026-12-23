import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";


/** A strip column's cross jets at the loop and at the rail. */
export interface IConstructionSplitBandStripColumn {
  start: IAutoMovieBlendCrossJet;
  end: IAutoMovieBlendCrossJet;
}
