import type { IAutoMovieBlendCrossJet } from "@automovie/interface";

/** A strip column's cross jets at the loop and at the rail. */
export interface IConstructionSplitBandStripColumn {
  start: IAutoMovieBlendCrossJet;
  end: IAutoMovieBlendCrossJet;
}
