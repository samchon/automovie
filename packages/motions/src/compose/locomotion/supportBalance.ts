import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareBearingTrunkBalance } from "../../everyday/internal/prepareBearingTrunkBalance";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../internal/arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_BALANCE_TOLERANCE } from "../../internal/balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { prepareHumanPostureCorrection } from "../../internal/walking-terrain/posture-correction/prepareHumanPostureCorrection";
import { prepareSupportCorrection } from "./prepareSupportCorrection";

/*
 * Apply the authored clock of a support action or its composition after the
 * constraint keys fix their times.
 */
export function supportBalance<P extends HumanPhysics.IBalanced>(
  context: IAutoMovieMotionHumanActionContext<P>,
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
    context.params,
    {},
    context.offset,
    plan,
    context.time,
  );
  if (window === null)
    return { ...plan, ...HumanPhysics.declared(context.params, null) };
  // Lumbar rotation preserves lower-body contacts directly. A pinned arm or
  // pelvis instead requires the constrained fit on that sample's actual anchors.
  const intersects: ReturnType<typeof HumanPhysics.prepareIntersects> =
    HumanPhysics.prepareIntersects(window);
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
    ...HumanPhysics.declared(context.params, window),
    posture: correct(plan.posture),
    ...(plan.preparePosture === undefined
      ? {}
      : { preparePosture: (channels) => correct(plan.preparePosture!(channels)) }),
  };
}

/*
 * Contacts carried on the lumbar subtree by the whole-body key fit.
 */
function upper(contact: IAutoMovieMotionHumanContactWindow): boolean {
  return (
    contact.part === "back" ||
    contact.part.endsWith("Arm") ||
    contact.part.endsWith("Hand")
  );
}
