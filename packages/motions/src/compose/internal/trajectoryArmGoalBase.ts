import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { HUMAN_CHANNEL_ORDER } from "./HUMAN_CHANNEL_ORDER";
import { prepareHumanArmObservationLimbs } from "./humanArmObservationReaching";
import type { ITrajectoryArmGoalArm } from "./ITrajectoryArmGoalArm";
import type { ITrajectoryArmGoalBaseScope } from "./ITrajectoryArmGoalBaseScope";
import { prepareTrajectoryArmGoalBaseEnded } from "./trajectoryArmGoalBaseEnded";
import type { TrajectoryArmGoalLimb } from "./TrajectoryArmGoalLimb";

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
    kept,
    returned,
    read,
    laid,
    composed,
  }: ITrajectoryArmGoalBaseScope = scope;
  const keeps: boolean = props.after === "angles";
  const base: IAutoMovieMotionHumanActionPlan | undefined = props.base;
  const arms: readonly IArm[] = scope.arms.map(
    (arm: ITrajectoryArmGoalArm, a: number): IArm => {
      const span: IAutoMovieMotionHumanArmPlanned.ISpan =
        arm.span ?? props.span;
      return {
        limb: arm.side === "left" ? "leftArm" : "rightArm",
        tracked: arm.tracked === true,
        start: span.start,
        end: span.end,
        without: prepareHumanArmObservationLimbs(arm.side),
        ended: prepareTrajectoryArmGoalBaseEnded(arm.side),
        returned: returned[a]!,
      };
    },
  );
  // Once laid, an arm on its trajectory (`AutoMovieMotionHumanArmCarry.carried`
  // writes the planned trajectory there, not tracking a live goal) reads no
  // goal, and the base deletes it: the base asks the law for every channel
  // but those arms, so a law that honours the demand skips their goals
  // (`IAutoMovieMotionHumanActionPlan.posture`'s `channels`): demand-driven
  // evaluation of only the required parts, as an engine's animation graph
  // evaluates only its required bones. The demand by the arms left unread.
  const unleft: readonly AutoMovieMotionHumanChannel[] = without("leftArm");
  const unright: readonly AutoMovieMotionHumanChannel[] = without("rightArm");
  const neither: readonly AutoMovieMotionHumanChannel[] = without(
    "leftArm",
    "rightArm",
  );
  function demand(
    t: number,
  ): readonly AutoMovieMotionHumanChannel[] | undefined {
    if (!laid()) return undefined;
    let left: boolean = false;
    let right: boolean = false;
    for (const arm of arms) {
      if (t < arm.start) continue;
      if (!arm.tracked && (t < arm.end || keeps)) {
        if (arm.limb === "leftArm") left = true;
        else right = true;
      }
      // An arm whose carry writes this second off its trajectory reads its goal
      // (`AutoMovieMotionHumanArmCarry.carried`): the whole posture is read
      // once for both, as before.
      else if (t < arm.end) return undefined;
    }
    if (left) return right ? neither : unleft;
    return right ? unright : undefined;
  }
  return {
    ...plan,
    posture: (
      t: number,
      _channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      // A law whose goal reads another performer gives its posture without
      // the traced goals (`base`), so laying the trajectory never evaluates the
      // live goal, and the other performer is read only as `perceived` says.
      const channels: readonly AutoMovieMotionHumanChannel[] | undefined =
        demand(t);
      const posture: IAutoMovieMotionHumanPosture =
        base === undefined
          ? read(t, projection, channels)
          : base.posture(t, channels, projection);
      let limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
      let joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
      for (const [a, arm] of arms.entries()) {
        // Before its trajectory the arm is the plan's own: its goal stays, so a
        // trajectory that starts after the action does takes over from the arm
        // the plan shows, never from a frozen rest.
        if (t < arm.start) continue;
        if (t <= arm.end) {
          limbs = arm.without(limbs);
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
        if (keeps) limbs = arm.without(limbs);
        // Before the composition is laid, another arm of the group whose span
        // runs on is planned on this base past this arm's end: the arm then
        // stands where its trajectory returns it, the plan's own arm at the span's
        // end (`returned`, its `back`). Once laid, the angles the trajectory ended
        // with, which the plan's preparation keeps (`kept`); a read before that
        // reads them off the composition.
        const angles: IAutoMovieMotionHumanPosture["joints"] = laid()
          ? (kept[a] ?? arm.ended(composed().posture(arm.end)))
          : arm.returned;
        joints = { ...joints, ...angles };
      }
      return { ...posture, limbs, joints };
    },
  };
}

/*
 * One traced arm.
 */
interface IArm {
  /*
   * Its limb.
   */
  limb: TrajectoryArmGoalLimb;

  /*
   * Whether it follows a live goal on its hold.
   */
  tracked: boolean;

  /*
   * The second its trajectory starts.
   */
  start: number;

  /*
   * The second its trajectory ends.
   */
  end: number;

  /*
   * A posture's goals without its own.
   */
  without: ReturnType<typeof prepareHumanArmObservationLimbs>;

  /*
   * Its joints in a posture.
   */
  ended: ReturnType<typeof prepareTrajectoryArmGoalBaseEnded>;

  /*
   * Its angles where its trajectory is to end, before the composition is laid.
   */
  returned: IAutoMovieMotionHumanPosture["joints"];
}

/*
 * Every channel but the given arms.
 */
function without(
  ...limbs: readonly TrajectoryArmGoalLimb[]
): readonly AutoMovieMotionHumanChannel[] {
  return HUMAN_CHANNEL_ORDER.filter(
    (channel: AutoMovieMotionHumanChannel): boolean =>
      !limbs.some((limb: TrajectoryArmGoalLimb): boolean => limb === channel),
  );
}
