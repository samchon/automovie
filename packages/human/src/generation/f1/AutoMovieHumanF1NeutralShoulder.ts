import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import type { IHumanNeutralShoulderParams } from "../../internal/trunk-connections/neutral-shoulder/IHumanNeutralShoulderParams";
import { computeHumanNeutralShoulderRotation } from "../../internal/trunk-connections/neutral-shoulder/computeHumanNeutralShoulderRotation";
import { HUMAN_F1_NEUTRAL_SHOULDER_PARAMS } from "./HUMAN_F1_NEUTRAL_SHOULDER_PARAMS";

/**
 * F1's resting neutral shoulder abduction delegating to the general
 * parameterized clearance solver with the F1 specimen preset as default.
 */
export namespace AutoMovieHumanF1NeutralShoulder {
  /** Widths of a bin, mm: depth under the shoulder, and front to back. */
  export const BIN: readonly [number, number] = [
    HUMAN_F1_NEUTRAL_SHOULDER_PARAMS.depthBinMm,
    HUMAN_F1_NEUTRAL_SHOULDER_PARAMS.forwardBinMm,
  ];

  /**
   * The gap kept between the two skins, mm. ESTIMATE: more than the sampled
   * rings and the drawn facets stand off the skins.
   */
  export const GAP_MM: number = HUMAN_F1_NEUTRAL_SHOULDER_PARAMS.clearanceGapMm;

  /**
   * The humerus's neutral rotation on the thorax.
   *
   * @param placed The assembly the neutral's skin is built at, the arm straight
   *   below its shoulder and the shoulder and the hip on their reference mounts.
   * @param hip The hip's rotation on the pelvis at the neutral.
   * @param layer Station pitch of the sampled rings, mm.
   * @param params Injectable clearance and spatial bin parameters (defaults to F1 preset).
   * @returns The abduction as a rotation in the thorax's axes.
   */
  export function rotation(
    placed: IAutoMovieHumanF1.IAssembly,
    hip: AutoMovieMatrix3Tuple,
    layer: number,
    params: IHumanNeutralShoulderParams = HUMAN_F1_NEUTRAL_SHOULDER_PARAMS,
  ): AutoMovieMatrix3Tuple {
    return computeHumanNeutralShoulderRotation(placed, hip, layer, params);
  }
}
