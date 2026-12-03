import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanNeutralBody,
  IAutoMovieHumanNeutralForearm,
} from "@automovie/interface";

import { AutoMovieHumanNeutralTurn } from "./AutoMovieHumanNeutralTurn";
import { AutoMovieHumanSkeletonMath } from "./AutoMovieHumanSkeletonMath";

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
  export const WRIST_TWIST: number = 0.5;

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
    const s: number = side === "left" ? 1 : -1;

    // The hand's radial side comes to the front; the turn is the achieved
    // forearm rotation.
    const radial: AutoMovieVector3Tuple = AutoMovieHumanSkeletonMath.unit(
      AutoMovieHumanNeutralTurn.perpendicular(
        AutoMovieHumanSkeletonMath.rotate(
          bent,
          body.between(`${side}LittleProximal`, `${side}IndexProximal`),
        ),
        down,
      ),
    );
    const rotation: number = Math.atan2(
      AutoMovieHumanNeutralTurn.dot(
        AutoMovieHumanNeutralTurn.cross(
          radial,
          AutoMovieHumanNeutralTurn.FORWARD,
        ),
        down,
      ),
      AutoMovieHumanNeutralTurn.dot(radial, AutoMovieHumanNeutralTurn.FORWARD),
    );
    function twist(share: number): AutoMovieQuaternionTuple {
      return AutoMovieHumanSkeletonMath.fromAxisAngle(
        down,
        (rotation * share * 180) / Math.PI,
      );
    }
    return {
      lower: AutoMovieHumanSkeletonMath.multiply(
        twist(1 - WRIST_TWIST),
        straight,
      ),
      hand: AutoMovieHumanSkeletonMath.multiply(twist(1), bent),
      pronation: (s * rotation * 180) / Math.PI,
    };
  }
}
