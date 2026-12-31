import type { IAutoMovieStagingRelation } from "@automovie/interface";

/** One time in which a relation does not hold, after what comes in every pass of a cycle is written out. */
export interface IReadingExclusion {
  /** Place of the declared exclusion that it comes from. */
  readonly origin: number;

  /** The exclusion with its moments as they are named from the relation. */
  readonly value: IAutoMovieStagingRelation.IExclusion;
}
