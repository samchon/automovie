import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { humanArmPlannedTogether } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { prepareHumanArmJointCarry } from "../../compose/internal/motionHumanArmJointCarry";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import type { gesture } from "./gesture";
import type { gestureAdmit } from "./gestureAdmit";
import { gestureHands } from "./gestureHands";
import { gestureJoints } from "./gestureJoints";
import { gestureStroke } from "./gestureStroke";
import { prepareHandGoals } from "./handGoals";
import { humanTrunkPoseBow } from "../../compose/internal/humanTrunkPoseBow";
import { HUMAN_CHANNEL_ORDER } from "../../compose/internal/HUMAN_CHANNEL_ORDER";

/*
 * A gesture's planned posture (`gesture.plan`): the envelope that rises in the
 * preparation and falls in the retraction, a bow's pitch about the hips, the
 * posture before the arms with the head, shoulder and trunk angles and each
 * moving hand's request, the arms planned over the whole gesture as one
 * trajectory, and the plan with its prepared playback. Read from the plan's
 * context, Effort, phases, base and moving hands.
 * Parameter scope: What the gesture's plan is built from.
 * Returns: The plan.
 */
export function gesturePlanned(
  scope: gesturePlanned.IScope,
): IAutoMovieMotionHumanActionPlan {
  const {
    context,
    p,
    body,
    mods,
    cycles,
    depth,
    sides,
    at0,
    moving,
    input,
    phases,
    events,
    variations,
    window,
    base,
    direct,
    claimed,
  }: gesturePlanned.IScope = scope;
  const duration: number = phases.end;
  const prepare: number = phases.time("strokeStart");
  const strokeEnd: number = phases.time("strokeEnd");
  const retractAt: number = phases.time("retract");
  const rising: (t: number) => number = phases.ratio("prepare", "strokeStart");
  const falling: (t: number) => number = phases.ratio("retract", "end");
  const stroking: (t: number) => number = phases.linear(
    "strokeStart",
    "strokeEnd",
  );
  function weight(t: number): number {
    return t < prepare ? rising(t) : t <= retractAt ? 1 : 1 - falling(t);
  }

  // A bow: the trunk pitched about the hips by the transport's share of its
  // depth, the hips moved back by the balance shift solved at the deepest
  // pitch and scaled by the pitch's sine in between (`humanTrunkPoseBow`).
  const bowing: IAutoMovieMotionHumanPrimitive | undefined =
    p.kind === "bow"
      ? humanTrunkPoseBow(
          {
            body,
            standing: at0,
            peak: depth * mods.extent,
            start: 0,
            end: duration,
            weight,
          },
          window,
        )
      : undefined;
  // What the kind, the cycles and the extent fix, once.
  const add: ReturnType<typeof gestureJoints.prepareAdd> | undefined =
    direct.length === 0
      ? undefined
      : gestureJoints.prepareAdd(p.kind, cycles, mods.extent);
  const curl: ReturnType<typeof gestureStroke.prepareCurl> =
    gestureStroke.prepareCurl(p.kind, cycles);
  const goals: ReturnType<typeof prepareHandGoals> = prepareHandGoals(
    body,
    sides,
  );
  function prior(
    t: number,
    geometry: boolean = true,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): gestureHands.IPrior {
    const envelope: number = weight(t);
    const u: number = stroking(t);
    let posture: IAutoMovieMotionHumanPosture = base.posture(
      t,
      undefined,
      projection,
    );
    if (bowing !== undefined) posture = bowing.write(posture, t);

    // Head, shoulder and trunk angles, added to what the stand holds.
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    if (add !== undefined) add(joints, u, envelope);

    const requests: IAutoMovieMotionHumanArmTarget.ISided[] = [];
    for (const one of moving) {
      if (!geometry) {
        one.hand.fingers(
          { shape: one.shape, curl: curl(u, mods.extent) },
          envelope,
          joints,
        );
        continue;
      }
      const hand: IPlanPriorHand = one.hand.hand(
        posture,
        one.stroke(u, input(posture, t, one.side)),
        envelope,
        joints,
      );
      requests.push(hand.request);
    }
    return { posture: { ...posture, joints }, requests, envelope };
  }
  // The arms planned over the whole gesture as one trajectory, when the
  // gesture is planned, so no posture read plans them.
  const arms: readonly IAutoMovieMotionHumanArmTrajectory.Played[] | undefined =
    sides.length === 0
      ? undefined
      : gestureHands.planned(
          body,
          { start: 0, ready: prepare, relax: retractAt, end: duration },
          moving,
          (
            at: number,
            _channels?: readonly AutoMovieMotionHumanChannel[],
            projection?: IAutoMovieMotionHumanPosture.Projection,
          ): gestureHands.IPrior => prior(at, true, projection),
          weight,
          // The gesture's span is its own, timed by its tempo.
          humanArmPlannedTogether(context.handover, true, context.tempo),
        );

  const written: ReturnType<typeof gestureHands.prepareWritten> | undefined =
    arms === undefined ? undefined : gestureHands.prepareWritten(sides, arms);
  // The moving arms at the entry and at rest, as the carry reads them.
  const entered: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
  > = moving.reduce(
    (angles, one: gestureHands.IMovingArm) => ({
      ...angles,
      [one.side]: one.begin,
    }),
    {},
  );
  const rested: Partial<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
  > = moving.reduce(
    (angles, one: gestureHands.IMovingArm) => ({
      ...angles,
      [one.side]: one.rest,
    }),
    {},
  );

  const carry: ReturnType<typeof prepareHumanArmJointCarry> =
    prepareHumanArmJointCarry(body);
  const planned: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events,
    ...(variations.length === 0 ? {} : { variations }),
    ...HumanPhysics.declared(context.params, window),
    contacts: base.contacts,

    // The hands the gesture moves, so a hand that holds a prop is refused it.
    ...(sides.length === 0 ? {} : { hands: sides }),
    ...(context.carrier === undefined
      ? {}
      : {
          enteredChannels: HUMAN_CHANNEL_ORDER.filter(
            (channel: AutoMovieMotionHumanChannel): boolean =>
              sides.some(
                (side: AutoMovieHumanSide): boolean =>
                  channel === `${side}Arm` || channel === `${side}Hand`,
              ),
          ),
          channels: HUMAN_CHANNEL_ORDER.filter(
            (c: AutoMovieMotionHumanChannel): boolean => claimed.includes(c),
          ),
        }),
    posture: (t, _channels, projection) => {
      // The last instant of the gesture is read by clamping.
      const clamped: number = Math.min(duration, Math.max(0, t));
      if (clamped > 0 && clamped < duration)
        return interior(clamped, projection);
      const { posture, requests, envelope }: gestureHands.IPrior = prior(
        clamped,
        true,
        projection,
      );
      return arms === undefined
        ? posture
        : carry(
            goals(posture, requests),
            clamped < prepare ? entered : rested,
            envelope,
            undefined,
          );
    },
  };
  /*
   * Read fingers and the base at the actual second, then write the prepared
   * moving arms.
   */
  function interior(
    t: number,
    projection: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IAutoMovieMotionHumanPosture {
    const { posture }: gestureHands.IPrior = prior(t, false, projection);
    return written === undefined ? posture : written(posture, t);
  }

  const exact: IAutoMovieMotionHumanActionPlan["posture"] = planned.posture;
  const bounds: readonly number[] = [
    0,
    prepare,
    strokeEnd,
    retractAt,
    duration,
  ];
  const sourcePlayback: IAutoMovieMotionHumanPlayback = {
    mode: "posture",
    phases: bounds.slice(0, -1).map((from, index) => ({
      from,
      to: bounds[index + 1]!,
      sample: (t, channels, projection) => ({
        posture:
          t === 0 || t === duration
            ? exact(t, channels, projection)
            : interior(t, projection),
      }),
    })),
  };
  HumanPreparedPlayback.attach(planned, body, sourcePlayback);
  return planned;
}

/*
 * What a gesture's planned posture reads.
 */
export namespace gesturePlanned {
  /*
   * One moving hand: its arm at the entry and at rest, its stroke, its
   * prepared writer and its shape.
   */
  export interface IMoving extends gestureHands.IMovingArm {
    /*
     * The hand's stroke (`gestureStroke.prepareHand`).
     */
    stroke: ReturnType<typeof gestureStroke.prepareHand>;

    /*
     * The hand's prepared writer (`gestureHands.prepare`).
     */
    hand: ReturnType<typeof gestureHands.prepare>;

    /*
     * The hand's shape.
     */
    shape: IAutoMovieMotionHumanHand.Shape;
  }

  /*
   * What a gesture plan is built from.
   */
  export interface IScope {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams>;

    /*
     * The action's parameters.
     */
    p: IAutoMovieMotionHumanGesture.IParams;

    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The Effort's modifiers.
     */
    mods: IAutoMovieMotionHumanEffort.IModifiers;

    /*
     * The stroke's cycles (`gestureAdmit`).
     */
    cycles: gestureAdmit.IAdmitted["cycles"];

    /*
     * A bow's depth, degrees (`gestureAdmit`).
     */
    depth: gestureAdmit.IAdmitted["depth"];

    /*
     * The moving hands (`gestureAdmit`).
     */
    sides: gestureAdmit.IAdmitted["sides"];

    /*
     * The body under the gesture at its start.
     */
    at0: IAutoMovieMotionHumanPosture;

    /*
     * Each moving hand, in the hands' order.
     */
    moving: readonly IMoving[];

    /*
     * A moving hand's stroke input at a second.
     * Parameter base: The posture under the hand.
     * Parameter t: Seconds.
     * Parameter side: The hand.
     * Returns: The stroke input.
     */
    input: (
      base: IAutoMovieMotionHumanPosture,
      t: number,
      side: AutoMovieHumanSide,
    ) => gestureStroke.IInput;

    /* The shared clock for the base and the active gesture. */
    phases: IAutoMovieMotionHumanPhases<gesture.Instant>;

    /*
     * The plan's events.
     */
    events: IAutoMovieMotionHumanActionPlan["events"];

    /* The skill ranges read while preparing the free stroke. */
    variations: readonly IAutoMovieMotionHumanVariation.IUse[];

    /*
     * The physical window.
     */
    window: IAutoMovieMotionHumanBalance.Window;

    /*
     * The body under the gesture.
     */
    base: IAutoMovieMotionHumanActionPlan;

    /*
     * The direct bones the gesture's kind claims.
     */
    direct: readonly AutoMovieHumanoidBone[];

    /*
     * The channels the gesture claims from its carrier.
     */
    claimed: AutoMovieMotionHumanChannel[];
  }
}
/*
 * The record of `IPlanPriorHand`'s site.
 */
type IPlanPriorHand = {
  request: IAutoMovieMotionHumanArmTarget.ISided;
  fingers: IAutoMovieMotionHumanPosture["joints"];
};
