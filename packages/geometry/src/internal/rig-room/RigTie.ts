import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** A coupling that can bind for a while or one way. */
export type RigTie =
  | IAutoMovieResolvedRig.ISum
  | IAutoMovieResolvedRig.ITable
  | IAutoMovieResolvedRig.IRod
  | IAutoMovieResolvedRig.ISwing;
