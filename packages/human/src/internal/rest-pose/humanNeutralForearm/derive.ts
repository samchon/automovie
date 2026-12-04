import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanNeutralBody, IAutoMovieHumanNeutralForearm } from "@automovie/interface";
import { AutoMovieHumanNeutralTurn } from "../../../skeleton/AutoMovieHumanNeutralTurn";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

import { WRIST_TWIST } from "./WRIST_TWIST";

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
