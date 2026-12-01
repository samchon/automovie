import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanPostureCorrection } from "../internal/prepareHumanPostureCorrection";
import { HUMAN_BALANCE_TOLERANCE } from "../internal/HUMAN_BALANCE_TOLERANCE";
import { prepareBearingTrunkBalance } from "../../everyday/internal/prepareBearingTrunkBalance";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { prepareSupportCorrection } from "./prepareSupportCorrection";
import type { IAutoMovieMotionHumanPrimitive } from "@automovie/interface";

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
    context.start,
    plan,
    context.instant,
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
        plan.duration * contact.from,
        plan.duration * contact.to,
      ),
  );
  const adjust: IAutoMovieMotionHumanPrimitive["write"] =
    window.by === "trunk" && !pinned
      ? prepareBearingTrunkBalance(
          context.body,
          window,
          plan.duration,
          plan.contacts,
        )
      : prepareSupportCorrection(context.body, window, plan);
  // The correction is solved at its knots on the plan's own posture and read
  // from their trajectory (`prepareHumanPostureCorrection`): the support changes
  // where a contact window opens or closes.
  const corrected: (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
) => IAutoMovieMotionHumanPosture =
    prepareHumanPostureCorrection(
      (seconds: number): IAutoMovieMotionHumanPosture => plan.posture(seconds),
      window,
      plan.contacts.flatMap(
        (contact: IAutoMovieMotionHumanContactWindow): number[] => [
          contact.from * plan.duration,
          contact.to * plan.duration,
        ],
      ),
      (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => adjust(posture, seconds),
      {
        root: HUMAN_BALANCE_TOLERANCE,
        angle: AutoMovieEngineRomTolerance,
        step: HUMAN_ARM_TRAJECTORY_STEP,
      },
    );
  return {
    ...plan,
    ...HumanPhysics.declared(context.params, window),
    posture: (seconds, channels, projection) =>
      corrected(
        plan.posture(seconds, channels, projection),
        seconds,
      ),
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
