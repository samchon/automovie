import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareBearingTrunkBalance } from "../floor-support/bracing/prepareBearingTrunkBalance";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_BALANCE_TOLERANCE } from "../balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { prepareHumanPostureCorrection } from "../walking-terrain/posture-correction/prepareHumanPostureCorrection";
import { prepareSupportCorrection } from "../body-kinematics/prepareSupportCorrection";
import type { IBalanced as IHumanPhysicsBalanced } from "../law/human-physics/IBalanced";
import { prepare as humanPhysicsPrepare } from "../law/human-physics/prepare";
import { declared as humanPhysicsDeclared } from "../law/human-physics/declared";
import { prepareIntersects } from "../law/human-physics/prepareIntersects";

/**
 * Apply the authored clock of a support action or its composition after the
 * constraint keys fix their times.
 */
export function supportBalance<P extends IHumanPhysicsBalanced>(
  context: IAutoMovieMotionHumanActionContext<P>,
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const window: IAutoMovieMotionHumanBalance.Window = humanPhysicsPrepare(
    context.params,
    {},
    context.offset,
    plan,
    context.time,
  );
  if (window === null)
    return { ...plan, ...humanPhysicsDeclared(context.params, null) };
  // Lumbar rotation preserves lower-body contacts directly. A pinned arm or
  // pelvis instead requires the constrained fit on that sample's actual anchors.
  const intersects: ReturnType<typeof prepareIntersects> =
    prepareIntersects(window);
  const pinned: boolean = plan.contacts.some(
    (contact) =>
      upper(contact) &&
      intersects(
        plan.end * contact.start,
        plan.end * contact.end,
      ),
  );
  const adjust: IAutoMovieMotionHumanPrimitive["write"] =
    window.by === "trunk" && !pinned
      ? prepareBearingTrunkBalance(
          context.body,
          window,
          plan.end,
          plan.contacts,
        )
      : prepareSupportCorrection(context.body, window, plan);
  // The correction is solved at its knots on the plan's own posture and read
  // from their trajectory (`prepareHumanPostureCorrection`): the support changes
  // where a contact window opens or closes.
  const corrected: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture =
    prepareHumanPostureCorrection(
      (t: number): IAutoMovieMotionHumanPosture => plan.posture(t),
      window,
      plan.contacts.flatMap(
        (contact: IAutoMovieMotionHumanContactWindow): number[] => [
          contact.start * plan.end,
          contact.end * plan.end,
        ],
      ),
      (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => adjust(posture, t),
      {
        root: HUMAN_BALANCE_TOLERANCE,
        angle: AutoMovieEngineRomTolerance,
        step: HUMAN_ARM_TRAJECTORY_STEP,
      },
    );
  function correct(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) =>
      corrected(read(t, projection, evaluation), t);
  }
  return {
    ...plan,
    ...humanPhysicsDeclared(context.params, window),
    posture: correct(plan.posture),
    ...(plan.preparePosture === undefined
      ? {}
      : { preparePosture: (channels) => correct(plan.preparePosture!(channels)) }),
  };
}

/**
 * Contacts carried on the lumbar subtree by the whole-body key fit.
 */
function upper(contact: IAutoMovieMotionHumanContactWindow): boolean {
  return (
    contact.part === "back" ||
    contact.part.endsWith("Arm") ||
    contact.part.endsWith("Hand")
  );
}
