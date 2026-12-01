import type { IAutoMovieMotionHumanBindPartnerRegion } from "./IAutoMovieMotionHumanBindPartnerRegion";

export interface IAutoMovieMotionHumanBindPartnerSavedRegion extends Omit<
  IAutoMovieMotionHumanBindPartnerRegion,
  "type"
> {
  type?: never;
}
