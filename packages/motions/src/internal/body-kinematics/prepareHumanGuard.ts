import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { preparePosedHumanGuard } from "./preparePosedHumanGuard";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/*
 * The fighting guard's two glove goals on a posture's trunk
 * (`AutoMovieMotionHumanGuard.hold`): both fists at their ear's height the same
 * short distance ahead of their jaw, the rear one outside its ear and the lead
 * one before its own shoulder; a boxing guard nearer, between jaw and ear
 * height.
 *
 * The guard of a striker who faces kicks as well as punches: the rear hand "as
 * if holding a phone to your ear and then pushed forward just in front of your
 * face", the front hand "at the same height" before its own shoulder (the
 * boxing and MMA guard; the Muay Thai guard's arms "projected out further" with
 * "nearly vertical forearms"). Each place answers a measured line of the staged
 * scenes on the average man (two equal guards, 0.99 m apart for a punch, 0.83 m
 * for a kick): a jab runs down the line at the face's height, so each glove
 * stands 0.06 m or more beside it; a rear straight passes the other's lead
 * glove where the line is 0.11 m from the head's centre line, so the lead glove
 * stands before its shoulder, 0.06 m outside it; a round kick's shin arrives at
 * the flank between 1.09 and 1.25 m, so the elbows hang above it only under
 * ear-high fists; and neither glove is carried beyond `near`, or the two guards
 * stand inside each other at the kick's range.
 *
 * The trunk is read once per posture by forward kinematics of the posture
 * without its limb goals, on the bones the places need.
 */
/**
 * Prepares the guard of one body, lead and style.
 * Parameter body: The unchanged canonical body.
 * Parameter lead: The leading side.
 * Parameter style: The glove carriage; the open guard when absent.
 * Returns: Both arm goals on a posture's trunk.
 */
export function prepareHumanGuard(
  body: IAutoMovieMotionHumanBody,
  lead: AutoMovieHumanSide,
  style?: IAutoMovieMotionHumanGuard.Style,
): (
  posture: IAutoMovieMotionHumanPosture,
) => Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal> {
  const read: ReturnType<typeof preparePosedHumanGuard> =
    preparePosedHumanGuard(body, lead, style);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture) =>
    read(resolve({ ...posture, limbs: {} }).pose);
}
