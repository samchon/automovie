import type { ISiegeArmEstimatesPin } from "./ISiegeArmEstimatesPin";

/** The `ESTIMATES`. */
export interface ISiegeArmEstimates {
  post: number;
  beam: number;
  box: number;
  pin: Readonly<ISiegeArmEstimatesPin>;
  winch: number;
}
