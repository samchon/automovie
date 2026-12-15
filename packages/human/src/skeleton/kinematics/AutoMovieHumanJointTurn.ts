import type {
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanNeutral,
} from "@automovie/interface";

import { humanJointTurnDerive } from "../../internal/joint/joint-turn/humanJointTurnDerive";

/**
 * Each joint's largest turn from its parent between the bind and the ends of
 * its pose channels: what a joint's transition must carry.
 *
 * Each channel turns its bone about its neutral axis, as the skeleton does,
 * after the bone's turn from the bind to neutral. The forearm's twist is shared
 * with the wrist as the skeleton shares it, a resting arm's abduction spans
 * what remains to overhead, and a hip's own flexion is the clinical one less
 * the pelvis's share with the other thigh down.
 */
export namespace AutoMovieHumanJointTurn {
  /**
   * Every joint's largest turn.
   *
   * @param neutral The body's anatomical neutral.
   * @param joints Its bind skeleton.
   * @returns Per joint, radians, at most a half turn.
   */
  export function derive(
    neutral: IAutoMovieHumanNeutral.IOutput,
    joints: readonly IAutoMovieHumanJointCentres.IJoint[],
  ): Map<string, number> {
    return humanJointTurnDerive(neutral, joints);
  }
}
