import { requireStandingEntry } from "./requireStandingEntry";
import { prepareEnteredPose } from "./prepareEnteredPose";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanEntryState,
  IAutoMoviePose,
  IAutoMovieJointPose,
  AutoMovieMotionHumanChannel,
} from "@automovie/interface";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { findHumanContactLimb } from "../../compose/prepared/findHumanContactLimb";

/** Hold the entry and remove joint or contact ownership for released limbs. */
export function prepareEnteredBase(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IEntered,
): IAutoMovieMotionHumanPreparedPart {
  if (context.carrier !== undefined) return prepareHumanPart({});
  if (props.standing === true) requireStandingEntry(context);
  const holds: IAutoMovieMotionHumanEntryState["holds"] | undefined =
    props.heldHands === "custody" ? context.entry.holds : undefined;
  const left: boolean = holds?.left !== undefined;
  const right: boolean = holds?.right !== undefined;
  if (!left && !right && props.releaseArm === undefined)
    return prepareEnteredPose(context, props.phases.end);
  const released: "leftArm" | "rightArm" | undefined =
    props.releaseArm === undefined ? undefined : `${props.releaseArm}Arm`;
  const pose: IAutoMoviePose = context.entry.pose;
  const supports: readonly IAutoMovieMotionHumanEntryState.ISupport[] =
    context.entry.supports;
  const entry: IAutoMovieMotionHumanEntryState = {
    ...context.entry,
    pose: left || right
      ? {
          ...pose,
          joints: pose.joints.filter(({ bone }: IAutoMovieJointPose): boolean => {
            const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
            return (
              !(left && (channel === "leftArm" || channel === "leftHand")) &&
              !(right && (channel === "rightArm" || channel === "rightHand"))
            );
          }),
        }
      : pose,
    supports: supports.filter(
      ({ kind, part }: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        !(left && part === "leftHand") &&
        !(right && part === "rightHand") &&
        (released === undefined || kind === "grip" || kind === "strike" ||
          findHumanContactLimb(part) !== released),
    ),
  };
  return prepareEnteredPose({ ...context, entry }, props.phases.end);
}
