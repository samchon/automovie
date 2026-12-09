import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import { HUMAN_F1_NEUTRAL_SHOULDER_PARAMS } from "../../../generation/f1/HUMAN_F1_NEUTRAL_SHOULDER_PARAMS";
import type { IHumanNeutralShoulderParams } from "../../trunk-connections/neutral-shoulder/IHumanNeutralShoulderParams";
import { computeHumanNeutralShoulderRotation } from "../../trunk-connections/neutral-shoulder/computeHumanNeutralShoulderRotation";

/**
 * Compute F1's neutral shoulder abduction rotation by delegating to the
 * general clearance solver with `HUMAN_F1_NEUTRAL_SHOULDER_PARAMS` as default.
 */
export function humanF1NeutralShoulderRotation(
  placed: IAutoMovieHumanF1.IAssembly,
  hip: AutoMovieMatrix3Tuple,
  layer: number,
  params: IHumanNeutralShoulderParams = HUMAN_F1_NEUTRAL_SHOULDER_PARAMS,
): AutoMovieMatrix3Tuple {
  return computeHumanNeutralShoulderRotation(placed, hip, layer, params);
}
