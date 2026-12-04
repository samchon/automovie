import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanCrutchSit,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { trajectoryArmGoal } from "../../../compose/internal/trajectoryArmGoal";
import { type ICrutchSitKitKit, type ICrutchSitKitOrder } from "./crutchSitKit";
import { prepareCrutchSitDown } from "./prepareCrutchSitDown";
import { prepareCrutchSitKit } from "./prepareCrutchSitKit";
import { prepareCrutchSitUp } from "./prepareCrutchSitUp";

/*
 * Sit down onto a chair with two crutches, or rise from it, in the prescribed
 * order (Cornell Health and HealthLinkBC, Using crutches).
 *
 * Sitting (`prepareCrutchSitDown`): the hands take the standing crutches' grips
 * (`taken`) as the injured leg lifts off the floor; both crutches are gathered
 * into the injured side's hand (`gathered`); the sound hand reaches back to the
 * chair's armrest or seat (`reached`); and the sit law lowers the body while
 * the crutches tilt on their planted tips. Rising (`prepareCrutchSitUp`): the rise law
 * stands the body on the sound leg while the sound hand pushes on the chair and
 * the crutches come back upright; the sound hand takes its crutch back
 * (`taken`), and both are planted in the tripod (`planted`). The injured leg is
 * held off the floor throughout.
 *
 * Both arms are laid as one trajectory (`trajectoryArmGoal`) from the second the hands
 * hold the crutches. The crutches are held, never leaned on: the hands carry
 * them by grip windows, a wear and holds.
 */
export const HumanCrutchSit: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCrutchSit> =
  {
    name: "crutchSit",
    interrupts: {},
    plan: planHumanCrutchSit,
  };

/*
 * Sit down onto a chair with two crutches, or rise from it, in the prescribed
 * order (Cornell Health and HealthLinkBC, Using crutches).
 *
 * Sitting (`prepareCrutchSitDown`): the hands take the standing crutches' grips
 * (`taken`) as the injured leg lifts off the floor; both crutches are gathered
 * into the injured side's hand (`gathered`); the sound hand reaches back to the
 * chair's armrest or seat (`reached`); and the sit law lowers the body while
 * the crutches tilt on their planted tips. Rising (`prepareCrutchSitUp`): the rise law
 * stands the body on the sound leg while the sound hand pushes on the chair and
 * the crutches come back upright; the sound hand takes its crutch back
 * (`taken`), and both are planted in the tripod (`planted`). The injured leg is
 * held off the floor throughout.
 *
 * Both arms are laid as one trajectory (`trajectoryArmGoal`) from the second the hands
 * hold the crutches. The crutches are held, never leaned on: the hands carry
 * them by grip windows, a wear and holds.
 */
function planHumanCrutchSit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrutchSit>,
): IAutoMovieMotionHumanActionPlan {
  const kit: ICrutchSitKitKit = prepareCrutchSitKit(context);
  const order: ICrutchSitKitOrder =
    context.params.rise === true
      ? prepareCrutchSitUp(context, kit)
      : prepareCrutchSitDown(context, kit);
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: order.duration,
    events: [...order.events].sort(
      (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
        a.time - b.time,
    ),
    contacts: order.contacts,
    holds: order.holds,
    wears: order.wears,
    ...(order.base === undefined ? {} : { base: order.base }),
    posture: (t: number): IAutoMovieMotionHumanPosture => order.posture(t),
  };
  return trajectoryArmGoal({
    context,
    plan: goals,
    side: kit.injured,
    span: {
      start: 0,
      ready: order.ready,
      relax: order.duration,
      end: order.duration,
    },
    with: [
      {
        side: kit.sound,
      },
    ],
    after: "angles",
  });
}
