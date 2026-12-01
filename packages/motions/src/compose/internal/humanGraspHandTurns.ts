import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";
import type { IHumanGraspFrame } from "./HumanGrasp";
import { humanGraspReachAround } from "./humanGraspReachAround";
import { prepareHumanGraspHand } from "./prepareHumanGraspHand";

/*
 * Prepare a body's hand and one authored target for wrist goals at turns
 * about the target's wrapped axis and tilts about its approach.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter authored: The authored target, fixed through the search.
 * Returns: The wrist goal for a turn and a tilt, degrees; the same as
 * `prepare` on the target turned by `humanGraspReachAround`.
 */
export function humanGraspHandTurns(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  authored: IHumanGraspFrame,
): (turn: number, tilt: number) => IAutoMovieMotionHumanHand.IWrist {
  const hand: (
    target: IHumanGraspFrame,
    tilt?: number,
  ) => IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(body, side);
  return (turn: number, tilt: number): IAutoMovieMotionHumanHand.IWrist =>
    hand(humanGraspReachAround(authored, turn), tilt);
}
