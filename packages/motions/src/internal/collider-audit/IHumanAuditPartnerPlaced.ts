import type {
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";

import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";

/**
 * One person placed once at every audit sample, for every partner reading.
 */
export interface IHumanAuditPartnerPlaced {
  /** The person. */
  person: IAutoMovieMotionHumanAuditPartner.IPerson;

  /** The person's tangle model. */
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;

  /**
   * The placed segments and their bounding-sphere centres, kept at the
   * samples where the person's box meets another's, per sample.
   */
  frames: readonly (IEnteringFrame | undefined)[];

  /** Travel from the first retained placement, metres, at retained samples only. */
  travelled: readonly Float64Array[];
}
