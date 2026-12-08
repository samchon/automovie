import type { IAutoMovieConstructionBandEdge } from "@automovie/interface";

/** A band's loop read by the band's clock. */
export type Loop = (clock: number) => IAutoMovieConstructionBandEdge.ILoopJet;
