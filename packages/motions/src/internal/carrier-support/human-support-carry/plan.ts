import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanSupportAim, IAutoMovieMotionHumanSupportCarry, IAutoMovieRigidTransform, AutoMovieMotionHumanChannel, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { PlanContext } from "./PlanContext";
import { entered as humanSupportFrameEntered } from "../human-support-frame/entered";
import { prepareOf as humanSupportCarryPrepareOf } from "./prepareOf";
import { preparePlacement } from "../human-support-frame/preparePlacement";
import type { IPrepared as IHumanSupportAimPrepared } from "../human-support-aim/IPrepared";
import { prepare as humanSupportAimPrepare } from "../human-support-aim/prepare";
import { posture as humanSupportCarryPosture } from "./posture";
import { prepareLaunch as humanSupportCarryPrepareLaunch } from "./prepareLaunch";

/*
 * The one owner of goals in a moving support's frame: a posture planned in the
 * world at an action's start, expressed in the support's frame there and
 * carried back to the world at every second by the support's rigid motion since
 * then. A stance on a cart's bed, a bow held on its target from a cantering
 * horse and a carbine presented from a moving car all plan once at their start
 * and are carried this way, so a goal on the support stays on it and the plan
 * stays a pure function of its seconds.
 *
 * The carry is the rigid transform `D(t) = F(t) F(start)^-1` of the support's
 * frame `F`: a point `p` goes to `F(t) F(start)^-1 p`, a rotation is turned by
 * the support's turn, and the heading by that turn's yaw about the vertical. A
 * goal attached to a bone (`HumanPosture.IGoal.on`) rides its bone already and
 * is left alone. On the ground the carry is the identity, so nothing changes
 * there.
 */

/**
 * A plan carried by the support its action is entered on
 * (`HumanSupportFrame`), claiming the channels it writes over its carrier:
 * the plan an act made in the world at its start, kept on the support.
 *
 * With an aim, the line planned at the start is re-taken on its world target
 * at every second (`HumanSupportAim`), and an aim the trunk and the arms
 * cannot keep at a frame of the act is refused here. The plan's launches (a
 * shot) are carried to their seconds with it, so a shot leaves the muzzle
 * where the displayed weapon is.
 * Parameter context: The action's context.
 * Parameter plan: The plan made at the start.
 * Parameter channels: The channels the plan claims over its carrier.
 * Parameter aim: The line kept on a world target; none when absent.
 * Returns: The carried plan. The ground branch keeps the input's stationarity
 * bounds; another support can move its world goals.
 * When keeping the aim asks the arms to present past
 * their bound (`HumanSupportAim.check`).
 */
export function plan(
  context: Pick<IAutoMovieMotionHumanActionContext, PlanContext>,
  plan: IAutoMovieMotionHumanActionPlan,
  channels: NonNullable<IAutoMovieMotionHumanActionPlan["channels"]>,
  aim?: IAutoMovieMotionHumanSupportAim.IAim,
): IAutoMovieMotionHumanActionPlan {
  // On the ground there is nothing to carry: the plan is kept as made.
  if (humanSupportFrameEntered(context).kind === "ground")
    return { ...plan, channels };
  const carryFilm: (
    t: number,
  ) => IAutoMovieMotionHumanSupportCarry.ICarry = ((
    placement: (t: number) => IAutoMovieRigidTransform,
  ): ReturnType<typeof humanSupportCarryPrepareOf> =>
    humanSupportCarryPrepareOf(placement(context.offset), placement))(
    preparePlacement(context),
  );
  const carryAt = (t: number): IAutoMovieMotionHumanSupportCarry.ICarry =>
    carryFilm(context.offset + t);
  const aimed: IHumanSupportAimPrepared | undefined =
    aim === undefined ? undefined : humanSupportAimPrepare(aim);
  // The root and the heading are the carrier's, which its own plan has
  // already carried; only the goals this plan made at its start ride on.
  function preparePosture(
    requested?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const read: IAutoMovieMotionHumanActionPlan.Read =
      aimed === undefined && requested !== undefined
        ? (plan.preparePosture?.(requested) ?? plan.posture)
        : plan.posture;
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const own: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      const carry: IAutoMovieMotionHumanSupportCarry.ICarry = carryAt(t);
      const placed: IAutoMovieMotionHumanPosture = {
        ...humanSupportCarryPosture(carry, own),
        root: own.root,
        yaw: own.yaw,
      };
      return aimed === undefined ? placed : aimed.posture(carry, placed);
    };
  }
  // Admission reads only yaw and joint angles, which the carried posture
  // retains from the source. It needs no carried limb goals.
  if (aimed !== undefined)
    aimed.check(
      (t: number): IAutoMovieMotionHumanPosture => plan.posture(t),
      carryAt,
      plan.end,
    );
  const { still: _still, legsStill: _legsStill, ...moving } = plan;
  return {
    ...moving,
    channels,
    posture: preparePosture(),
    preparePosture,
    ...(plan.launches === undefined
      ? {}
      : {
          launches: plan.launches.map(humanSupportCarryPrepareLaunch(context, carryFilm)),
        }),
  };
}
