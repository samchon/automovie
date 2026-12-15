import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanNeutralBody,
  IAutoMovieHumanNeutralForearm,
} from "@automovie/interface";

import { HUMAN_NEUTRAL_FOREARM_WRIST_TWIST } from "../../internal/rest-pose/neutral-forearm/HUMAN_NEUTRAL_FOREARM_WRIST_TWIST";
import { humanNeutralForearmDerive } from "../../internal/rest-pose/neutral-forearm/humanNeutralForearmDerive";

/**
 * The forearm's neutral: thumb forward.
 *
 * The forearm's zero is the mid position its range of motion is measured from
 * (thumbs forward, Neutral-0: DGUV F 4030), not palms forward, which is the
 * forearm fully supinated. The turn the bind's hand needs to bring its radial
 * side to the front is the achieved rotation, shared between the elbow end and
 * the wrist end of the one forearm bone.
 */
export namespace AutoMovieHumanNeutralForearm {
  /** Share of the forearm's twist the wrist carries. */
  export const WRIST_TWIST = HUMAN_NEUTRAL_FOREARM_WRIST_TWIST;

  /**
   * Derive one forearm's neutral.
   *
   * @param body The bind skeleton.
   * @param side Which arm.
   * @param straight The forearm's world turn before its twist.
   * @param bent The hand's world turn before the twist.
   * @param down The arm's unit direction at neutral.
   * @returns The forearm's and hand's turns and the achieved pronation.
   */
  export function derive(
    body: IAutoMovieHumanNeutralBody,
    side: "left" | "right",
    straight: AutoMovieQuaternionTuple,
    bent: AutoMovieQuaternionTuple,
    down: AutoMovieVector3Tuple,
  ): IAutoMovieHumanNeutralForearm.IOutput {
    return humanNeutralForearmDerive(body, side, straight, bent, down);
  }
}
