import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import type { IHumanStandFeet } from "../../internal/foot-support/IHumanStandFeet";
import type { IHumanStandSettle } from "../../internal/foot-support/IHumanStandSettle";
import { STAND_SWAY } from "../../internal/locomotion/STAND_SWAY";
import { prepareStandClearArms } from "../../internal/body-kinematics/prepareStandClearArms";
import { prepareStandFeet } from "../../internal/foot-support/prepareStandFeet";
import { prepareStandFeetOffset } from "../../internal/foot-support/prepareStandFeetOffset";
import { prepareStandRoot } from "../../internal/locomotion/prepareStandRoot";
import { prepareWriteStandFeet } from "../../internal/foot-support/prepareWriteStandFeet";

/*
 * A quiet stance's geometry from its entry, fitted once as data: where each
 * foot stands, the root over them, and the arms hanging relaxed beside the
 * thighs of that settled stance, which may stand wider or staggered than the
 * quiet stance.
 * Parameter context: The occurrence, its entry and the stance's support and sway.
 */
export function settleStand(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanStand.IParams, "on" | "sway">
  >,
): IHumanStandSettle {
  const yaw: number = context.entry.posture.yaw;
  const feet: IHumanStandFeet = prepareStandFeet(context.body)(
    context.entry,
    yaw,
  );
  const upright: IAutoMovieMotionHumanStandUpright.IAlignment =
    context.body.upright;
  const middle: IAutoMovieVector3 = prepareStandRoot(context.body)(
    feet.flat,
    yaw,
  );
  const sway: number =
    context.params.sway ?? STAND_SWAY * HumanSkill.sway(context.skill);
  AutoMovieMotionHumanRefusal.Bound.least("sway", sway, 0, "m");
  const left: IAutoMovieMotionHumanContactWindow.ISupport =
    HumanSupportFrame.contact(context, "leftFoot");
  const right: IAutoMovieMotionHumanContactWindow.ISupport =
    HumanSupportFrame.contact(context, "rightFoot");
  return {
    feet,
    from: context.entry.posture.root,
    middle,
    initial: prepareStandFeetOffset(context.body)(feet)(0),
    joints: {
      ...prepareStandClearArms(context.body)([
        prepareWriteStandFeet(context.body)(feet)(
          {
            root: middle,
            yaw,
            pitch: 0,
            roll: 0,
            joints: upright.joints,
            limbs: {},
          } satisfies IAutoMovieMotionHumanPosture,
          1,
        ),
      ]),
      ...upright.joints,
    },
    sway,
    supports: { left, right },
    on:
      context.params.on ??
      (context.entry.feet.left.planted &&
      context.entry.feet.right.planted &&
      left.kind === "prop" &&
      right.kind === "prop" &&
      left.subject === right.subject
        ? { prop: left.subject }
        : undefined),
  };
}
