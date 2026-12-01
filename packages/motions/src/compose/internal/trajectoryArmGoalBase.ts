import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "./motionHumanChannel";
import type { TrajectoryArmGoalLimb } from "./TrajectoryArmGoalLimb";
import type { TrajectoryArmGoalResolution } from "./TrajectoryArmGoalResolution";
import type { TrajectoryArmGoalProjection } from "./TrajectoryArmGoalProjection";
import { trajectoryArmGoalBones } from "./trajectoryArmGoal";
import type { ITrajectoryArmGoalBaseScope } from "./ITrajectoryArmGoalBaseScope";

/*
 * The base a traced plan is composed on (`trajectoryArmGoal`): the plan with each
 * traced arm's goal left out over its span, the plan's own arm before it, and
 * after it the angles its trajectory ended with or the arm the trajectory returns it
 * to; once laid, a second where every traced arm is on its trajectory asks the law
 * for every channel but those arms. Read from the trajectory's props, plan, arms,
 * kept and returned angles, posture reader, and whether and how it is laid.
 * Parameter scope: What the trajectory builds its base from.
 * Returns: The base plan.
 */
export function trajectoryArmGoalBase(
  scope: ITrajectoryArmGoalBaseScope,
): IAutoMovieMotionHumanActionPlan {
  const {
    props,
    plan,
    arms,
    kept,
    returned,
    read,
    laid,
    composed,
  }: ITrajectoryArmGoalBaseScope = scope;
  // Once laid, an arm on its trajectory (`AutoMovieMotionHumanArmCarry.carried`
  // writes the planned trajectory there, not tracking a live goal) reads no
  // goal, and the base deletes it: the base asks the law for every channel
  // but those arms, so a law that honours the demand skips their goals
  // (`IAutoMovieMotionHumanActionPlan.posture`'s `channels`): demand-driven
  // evaluation of only the required parts, as an engine's animation graph
  // evaluates only its required bones.
  function demand(
    seconds: number,
  ): readonly AutoMovieMotionHumanChannel[] | undefined {
    if (!laid()) return undefined;
    const unread: TrajectoryArmGoalLimb[] = [];
    for (const arm of arms) {
      const span: IAutoMovieMotionHumanArmPlanned.ISpan =
        arm.span ?? props.span;
      if (
        arm.tracked !== true &&
        seconds > span.start &&
        (seconds <= span.end || props.after === "angles")
      )
        unread.push(`${arm.side}Arm`);
      // An arm whose carry writes this second off its trajectory reads its goal
      // (`AutoMovieMotionHumanArmCarry.carried`): the whole posture is read
      // once for both, as before.
      else if (seconds >= span.start - 1e-9 && seconds <= span.end + 1e-9)
        return undefined;
    }
    if (unread.length === 0) return undefined;
    return HUMAN_CHANNEL_ORDER.filter(
      (channel: AutoMovieMotionHumanChannel): boolean =>
        !unread.some((limb: TrajectoryArmGoalLimb): boolean => limb === channel),
    );
  }
  const base: IAutoMovieMotionHumanActionPlan = {
    ...plan,
    posture: (
      seconds: number,
      _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      resolution?: TrajectoryArmGoalResolution,
      projection?: TrajectoryArmGoalProjection,
    ): IAutoMovieMotionHumanPosture => {
      // A law whose goal reads another performer gives its posture without
      // the traced goals (`base`), so laying the trajectory never evaluates the
      // live goal, and the other performer is read only as `perceived` says.
      const channels: readonly AutoMovieMotionHumanChannel[] | undefined =
        demand(seconds);
      const posture: IAutoMovieMotionHumanPosture =
        props.base === undefined
          ? read(seconds, resolution, projection, channels)
          : props.base.posture(seconds, channels, resolution, projection);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      let joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
      for (const arm of arms) {
        const limb: TrajectoryArmGoalLimb = `${arm.side}Arm`;
        const span: IAutoMovieMotionHumanArmPlanned.ISpan =
          arm.span ?? props.span;
        // Before its trajectory the arm is the plan's own: its goal stays, so a
        // trajectory that starts after the action does takes over from the arm
        // the plan shows, never from a frozen rest.
        if (seconds < span.start) continue;
        if (seconds <= span.end) {
          delete limbs[limb];
          continue;
        }

        // After its trajectory the arm keeps the angles the trajectory ended with,
        // carried by the body as it moves on (`after: "angles"`), or is the
        // plan's own again, its goal fitted on the body as it moves on from
        // the arm the trajectory ended on: the posture's arm joints carry that
        // arm, so the fit and the display's trajectory of the goal both continue
        // its swivel and branch (Tolani, Goswami and Badler 2000: the
        // feasible swivel nearest the previous solution), never another
        // elbow side for the same goal at the seam.
        if (props.after === "angles") delete limbs[limb];
        // Before the composition is laid, another arm of the group whose span
        // runs on is planned on this base past this arm's end: the arm then
        // stands where its trajectory returns it, the plan's own arm at the span's
        // end (`returned`, its `back`). Once laid, the angles the trajectory ended
        // with, which the plan's preparation keeps (`kept`); a read before that
        // reads them off the composition.
        const angles: IAutoMovieMotionHumanPosture["joints"] = laid()
          ? (kept.get(limb) ??
            trajectoryArmGoalBaseEnded(composed(), span.end, arm.side))
          : returned.get(limb)!;
        joints = { ...joints, ...angles };
      }
      return { ...posture, limbs, joints };
    },
  };
  return base;
}

/*
 * What the base of a traced plan reads.
 */
/*
 * An arm's angles where its trajectory ended, read off the composition.
 * Parameter composed: The composition.
 * Parameter end: The arm's span end, plan seconds.
 * Parameter side: The arm.
 * Returns: The arm's joints there.
 */
export function trajectoryArmGoalBaseEnded(
  composed: IAutoMovieMotionHumanActionPlan,
  end: number,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture["joints"] {
  const joints: IAutoMovieMotionHumanPosture["joints"] =
    composed.posture(end).joints;
  const out: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of trajectoryArmGoalBones(side))
    if (joints[bone] !== undefined) out[bone] = joints[bone];
  return out;
}
