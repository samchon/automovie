import { AutoMovieEngineGravity } from "@automovie/engine";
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
import type { IHumanStandFeet } from "./IHumanStandFeet";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import { prepareStandClearArms } from "./prepareStandClearArms";
import { prepareStandFeet } from "./prepareStandFeet";
import { prepareStandRoot } from "./prepareStandRoot";
import { prepareStandFeetOffset, prepareWriteStandFeet } from "./writeStandFeet";
import { STAND_SWAY } from "./STAND_SWAY";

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

/*
 * Refuse a stance whose feet the entry left unplanted too high above the floor:
 * a quintic settle peaks at 10 / sqrt(3) times its drop over the squared settle
 * time, so a drop it would pull down faster than gravity invents a floor the
 * body is not standing on.
 */
export function prepareRequireStandFloor(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
): (duration: number) => void {
  const drop: number = stand.from.y - stand.middle.y;
  const airborne: boolean =
    !context.entry.feet.left.planted && !context.entry.feet.right.planted;
  return (duration: number): void => {
    if (
      airborne &&
      ((10 / Math.sqrt(3)) * drop) / (duration * duration) >
        AutoMovieEngineGravity.STANDARD
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: drop,
        reason: `the entry is ${drop.toFixed(2)} m above the floor with no foot planted, so a stand has nothing to land on`,
        fix: "end the preceding action on the floor, for example a wireFlight to standing height or a wireArrest",
      });
  };
}