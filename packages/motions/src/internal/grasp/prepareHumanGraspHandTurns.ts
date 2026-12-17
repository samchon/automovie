import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { prepareHumanGraspHand } from "../grasp-target/prepareHumanGraspHand";
import type { IHumanGraspFrame } from "./IHumanGraspFrame";
import { prepareHumanGraspReachAround } from "./prepareHumanGraspReachAround";

/**
 * Prepare a body's hand and one authored target for wrist goals at turns
 * about the target's wrapped axis and tilts about its approach.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter authored: The authored target, fixed through the search.
 * Parameter socket: Seat a driven rod at the hand's grip socket before ranking.
 * Returns: The wrist goal for a turn and a tilt, degrees; the same as
 * `prepare` on the target turned by `prepareHumanGraspReachAround`.
 */
export function prepareHumanGraspHandTurns(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  authored: IAutoMovieMotionHumanGrasp.ITarget,
  socket?: true,
): (turn: number) => (tilt: number) => IAutoMovieMotionHumanHand.IWrist {
  const hand: (
    target: IHumanGraspFrame,
    tilt?: number,
  ) => IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(
    body,
    side,
    socket
      ? "grip"
      : authored.colliders.length === 1 && authored.colliders[0]!.shape.kind === "sphere"
        ? "flat"
        : "relaxed",
  );
  const around: (turn: number) => IHumanGraspFrame =
    prepareHumanGraspReachAround(authored);
  return (turn: number) => {
    const turned: IHumanGraspFrame = around(turn);
    return (tilt: number): IAutoMovieMotionHumanHand.IWrist => hand(
      turned,
      tilt,
    );
  };
}
