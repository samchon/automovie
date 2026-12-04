import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareWardrobeFootSupport } from "./prepareWardrobeFootSupport";

/** Solve the leg goals before binding the obstacle profile for the wrist. */
export function prepareWardrobeFootPlacedBend(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IWristBend {
  const support = prepareWardrobeFootSupport(body);
  const bend = AutoMovieMotionHumanBend.prepareSolveAt({
    body,
    side: hand,
    fallback: "hang",
  });
  return (posture): IWristBend =>
    bend({ posture, trunk: support(posture) });
}

type IWristBend = (
  wrist: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieVector3;
