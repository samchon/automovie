import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareElbowStrain } from "../motion-compiler/reach/elbow/prepareElbowStrain";
import { prepareWardrobeFootSupport } from "./prepareWardrobeFootSupport";

/** Solve the leg goals before binding the obstacle profile for the wrist. */
export function prepareWardrobeFootPlacedBend(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (wrist: IAutoMovieMotionHumanHand.IWrist) => IAutoMovieVector3 {
  const support = prepareWardrobeFootSupport(body);
  const bend = prepareElbowStrain({ body, side: hand, fallback: "hang" });
  return (posture: IAutoMovieMotionHumanPosture) => {
    const placed: ReturnType<typeof bend> = bend(
      { posture, trunk: support(posture) },
      true,
    );
    return (wrist: IAutoMovieMotionHumanHand.IWrist): IAutoMovieVector3 =>
      placed(wrist).value;
  };
}
