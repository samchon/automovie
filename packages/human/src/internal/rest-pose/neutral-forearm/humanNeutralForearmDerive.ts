import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanNeutralBody, IAutoMovieHumanNeutralForearm } from "@automovie/interface";
import { HUMAN_NEUTRAL_FOREARM_WRIST_TWIST } from "./HUMAN_NEUTRAL_FOREARM_WRIST_TWIST";
import { HUMAN_NEUTRAL_TURN_FORWARD } from "../neutral-turn/HUMAN_NEUTRAL_TURN_FORWARD";
import { humanNeutralTurnPerpendicular } from "../neutral-turn/humanNeutralTurnPerpendicular";
import { humanSkeletonMathFromAxisAngle } from "../../kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../../kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../../kinematics/skeleton-math/humanSkeletonMathRotate";
import { humanSkeletonMathUnit } from "../../kinematics/skeleton-math/humanSkeletonMathUnit";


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
export function humanNeutralForearmDerive(
  body: IAutoMovieHumanNeutralBody,
  side: "left" | "right",
  straight: AutoMovieQuaternionTuple,
  bent: AutoMovieQuaternionTuple,
  down: AutoMovieVector3Tuple,
): IAutoMovieHumanNeutralForearm.IOutput {
  const s: number = side === "left" ? 1 : -1;

  // The hand's radial side comes to the front; the turn is the achieved
  // forearm rotation.
  const radial: AutoMovieVector3Tuple = humanSkeletonMathUnit(
    humanNeutralTurnPerpendicular(
      humanSkeletonMathRotate(
        bent,
        body.between(`${side}LittleProximal`, `${side}IndexProximal`),
      ),
      down,
    ),
  );
  const rotation: number = Math.atan2(
    AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.cross(
        radial,
        HUMAN_NEUTRAL_TURN_FORWARD,
      ),
      down,
    ),
    AutoMovieEngineSolidVector.dot(radial, HUMAN_NEUTRAL_TURN_FORWARD),
  );
  function twist(share: number): AutoMovieQuaternionTuple {
    return humanSkeletonMathFromAxisAngle(
      down,
      (rotation * share * 180) / Math.PI,
    );
  }
  return {
    lower: humanSkeletonMathMultiply(
      twist(1 - HUMAN_NEUTRAL_FOREARM_WRIST_TWIST),
      straight,
    ),
    hand: humanSkeletonMathMultiply(twist(1), bent),
    pronation: (s * rotation * 180) / Math.PI,
  };
}
