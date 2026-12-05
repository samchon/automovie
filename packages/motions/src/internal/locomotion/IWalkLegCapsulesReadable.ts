import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The probes of one segment the audit reads in another
 * (`IPrepared.readable`).
 */
export interface IWalkLegCapsulesReadable {
  /**
   * The probes, in the first segment's frame.
   */
  probes: IAutoMovieVector3[];

  /**
   * Their reference depths, metres.
   */
  references: number[];

  /**
   * Whether any is a corner of the first segment's shapes rather than a point
   * of its bone's axis.
   */
  surface: boolean;
}
