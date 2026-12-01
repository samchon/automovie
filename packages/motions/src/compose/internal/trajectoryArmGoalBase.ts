import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { trajectoryArmGoal } from "./trajectoryArmGoal";
import { motionHumanChannel as HumanChannels } from "./motionHumanChannel";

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
  scope: trajectoryArmGoalBase.IScope,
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
  }: trajectoryArmGoalBase.IScope = scope;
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
    const unread: trajectoryArmGoal.Limb[] = [];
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
    return HumanChannels.ORDER.filter(
      (channel: AutoMovieMotionHumanChannel): boolean =>
        !unread.some((limb: trajectoryArmGoal.Limb): boolean => limb === channel),
    );
  }
  const base: IAutoMovieMotionHumanActionPlan = {
    ...plan,
    posture: (
      seconds: number,
      _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      resolution?: trajectoryArmGoal.Resolution,
      projection?: trajectoryArmGoal.Projection,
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
        const limb: trajectoryArmGoal.Limb = `${arm.side}Arm`;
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
            trajectoryArmGoalBase.ended(composed(), span.end, arm.side))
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
export namespace trajectoryArmGoalBase {
  /*
   * An arm's angles where its trajectory ended, read off the composition.
   * Parameter composed: The composition.
   * Parameter end: The arm's span end, plan seconds.
   * Parameter side: The arm.
   * Returns: The arm's joints there.
   */
  export function ended(
    composed: IAutoMovieMotionHumanActionPlan,
    end: number,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPosture["joints"] {
    const joints: IAutoMovieMotionHumanPosture["joints"] =
      composed.posture(end).joints;
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const bone of trajectoryArmGoal.bones(side))
      if (joints[bone] !== undefined) out[bone] = joints[bone];
    return out;
  }

  /*
   * What a trajectory builds its base from.
   */
  export interface IScope {
    /*
     * The trajectory's props.
     */
    props: trajectoryArmGoal.IProps;

    /*
     * The law's plan.
     */
    plan: IAutoMovieMotionHumanActionPlan;

    /*
     * The arms traced together, the trajectory's own first.
     */
    arms: readonly trajectoryArmGoal.IArm[];

    /*
     * Each arm's ending angles, solved when the traced plan is prepared.
     */
    kept: Map<trajectoryArmGoal.Limb, IAutoMovieMotionHumanPosture["joints"]>;

    /*
     * Each arm's return target, solved when the trajectory is built.
     */
    returned: Map<trajectoryArmGoal.Limb, IAutoMovieMotionHumanPosture["joints"]>;

    /*
     * The plan's posture at a second.
     * Parameter seconds: Seconds since the plan's start.
     * Parameter resolution: The borrowed forward-kinematics reader, if any.
     * Parameter projection: The borrowed range-of-motion projector, if any.
     * Parameter channels: The channels demanded of the plan; every channel when
     * absent.
     * Returns: The plan's posture.
     */
    read: (
      seconds: number,
      resolution?: trajectoryArmGoal.Resolution,
      projection?: trajectoryArmGoal.Projection,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ) => IAutoMovieMotionHumanPosture;

    /*
     * Whether the trajectory is laid: the composition exists.
     * Returns: Whether it is laid.
     */
    laid: () => boolean;

    /*
     * The composition, read only once the trajectory is laid.
     * Returns: The composed plan.
     */
    composed: () => IAutoMovieMotionHumanActionPlan;
  }
}
