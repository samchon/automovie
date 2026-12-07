import type { ICutBoundaryDemand } from "./ICutBoundaryDemand";
import type { PropContinuityRequirement } from "./PropContinuityRequirement";

/** An admitted requirement, ready to compare its two boundary samples. */
export interface ICutPropCompareCheck {
  type: "compare";

  /** The requirement's violation path. */
  path: string;
  requirement: PropContinuityRequirement;
  demand: ICutBoundaryDemand;
}
