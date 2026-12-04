import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKiss,
  AutoMovieHumanSide,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieVector3,
} from "@automovie/interface";
import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { humanBaseUnder } from "../partner-contact/humanBaseUnder";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanTouchLaidBend } from "../touch-placement/prepareHumanTouchLaidBend";
import { prepareHumanTouchLaidLaid } from "../touch-placement/prepareHumanTouchLaidLaid";
import { prepareMotionMeetingPlace } from "../meeting-timing/prepareMotionMeetingPlace";
import { touchPrimitive } from "../touch-placement/touchPrimitive";
import { handKissSide } from "./handKissSide";

/**
 * Write the presenting hand's transport and hold on the shared clock.
 * Parameter context: The presenter's action context.
 * Parameter side: The hand being presented.
 * Parameter meeting: The shared kiss's place and film instants.
 * Parameter clock: The meeting's local phrase clock.
 * Returns: The plan whose wrist lays the back of the hand on the meeting.
 */
export function presentHumanKissHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
  side: AutoMovieHumanSide,
  meeting: IAutoMovieMotionMeeting,
  clock: IAutoMovieMotionClock,
): IAutoMovieMotionHumanActionPlan {
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const placed: IAutoMovieMotionHumanTarget.IPlace = prepareMotionMeetingPlace(
    meeting,
    "contact",
  )(entry);
  const bend: IAutoMovieVector3 = prepareHumanTouchLaidBend(
    body,
    side,
    handKissSide,
    "across",
    "tangent",
  )(entry, placed);
  return composeMotionHumanAction({
    base: humanBaseUnder(context, clock.end),
    clock,
    primitives: touchPrimitive({
      body,
      clock,
      side,
      entry,
      rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
      effector: handKissSide,
      region: (): IAutoMovieMotionHumanTarget.IPlace => placed,
      kind: "press",
      count: 1,
      tangent: "across",
      lay: "tangent",
      bend,
      reference: prepareHumanTouchLaidLaid(
        body,
        side,
        handKissSide,
        "across",
        "tangent",
      )(entry, placed, bend),
    }),
    contact: "contact",
  });
}
