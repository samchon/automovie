import type { IFitted } from "../body-kinematics/prepare-human-grasp-search/IFitted";

/** A completed measurement, including one outside the demand's bounds. */
export interface IGraspDemandScore extends Pick<
  IFitted,
  "miss" | "departure" | "judged"
> {
  success: true;
}
