import type { IAutoMovieMotionHumanBindPartnerTarget } from "./IAutoMovieMotionHumanBindPartnerTarget";

export interface IAutoMovieMotionHumanBindPartnerSavedTarget extends Omit<
  IAutoMovieMotionHumanBindPartnerTarget,
  "type"
> {
  type?: never;
}
