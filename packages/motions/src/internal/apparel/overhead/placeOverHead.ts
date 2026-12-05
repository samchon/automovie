import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { humanTimingSeconds } from "../../human-reaction/balance/humanTimingSeconds";
import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";
import { motionClock } from "../../phase-clock/motionClock";
import { motionClockPhrase } from "../../staged-motion/partner-sequences/motionClockPhrase";
import { motionHumanHeld } from "../../compose/motionHumanHeld";
import { prepareHumanArmTargetOrigin } from "../../arm-targeting/prepareHumanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../../arm-targeting/prepareHumanArmTargetPoint";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { mapHumanActionPlan } from "../../action-preparation/mapHumanActionPlan";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { requireOtherPerformer } from "../../partner-contact/requireOtherPerformer";
import { prepareWornItemHolding } from "../../worn-prop/prepareWornItemHolding";
import { prepareWornItemGrasping } from "../../worn-prop/prepareWornItemGrasping";
import { OVERHEAD_BELOW } from "./OVERHEAD_BELOW";
import { OVERHEAD_PRESENT } from "./OVERHEAD_PRESENT";
import { placeOverHeadHandGap } from "./placeOverHeadHandGap";
import { placeOverHeadLean } from "./placeOverHeadLean";
import { placeOverHeadPartner } from "./placeOverHeadPartner";
import type { IOverheadPath } from "./IOverheadPath";
import type { IOverheadPlacement } from "./IOverheadPlacement";
import { prepareOverheadPath } from "./prepareOverheadPath";
import { placeOverHeadStance } from "./placeOverHeadStance";
import type { IOverheadLean } from "./IOverheadLean";
import type { IOverheadStanceChoice } from "./IOverheadStanceChoice";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * Set a neck loop over a partner's head. The loop's path is
 * `placeOverHeadPath`'s, read on the partner's displayed body at the action's
 * start, so a partner who bows, kneels or sits first is met where they are. The
 * hand that holds the loop at entry first presents it level before the chest
 * (its nearest edge `PRESENT` off the chest, `BELOW` the shoulders), turned as
 * it will go over the head, and the other hand closes on the loop's other
 * handle there by `ready`, without carrying it. Both hands guide the loop over
 * the head. If both grips cannot reach the nape together, the assisting hand
 * releases at `assistRelease` once the loop clears the head. At `strokeEnd` the
 * loop is worn on the partner's upper chest (the sternum region's bone) and the
 * carrying grip ends. Both arms are laid in one trajectory (`trajectoryArmGoal` with
 * `with`). Before any of it, the loop's inner half-breadth is checked against
 * the partner's head radius, and the hands' highest places, above the crown,
 * against the arm's reach from each shoulder, from the dresser's stance: chosen
 * as Vahrenkamp, Asfour and Dillmann 2013's Algorithm 1 tries base poses
 * (`AutoMovieMotionHumanTouchStance.choose`) between standing where it entered
 * and one adjustment step toward the hands' place at the crown
 * (`pickUpAdjust.stepped`), the first that clears it. A loop too narrow for the
 * head, or a crown neither stance clears (a standing tall partner), is refused
 * with the measure, so the partner bows or kneels. Down past the crown to a
 * seated partner's nape and chest the dresser hinges at the hips by the least
 * angle that keeps both wrists within their arms along the path
 * (`HumanTrunkPose`), as `dressPartner` reaches a kneeling crown.
 */
export const placeOverHead: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPlaceOverHead> =
  {
    name: "placeOverHead",
    interrupts: {},
    plan: planPlaceOverHead,
  };

/**
 * Set a neck loop over a partner's head. The loop's path is
 * `placeOverHeadPath`'s, read on the partner's displayed body at the action's
 * start, so a partner who bows, kneels or sits first is met where they are. The
 * hand that holds the loop at entry first presents it level before the chest
 * (its nearest edge `PRESENT` off the chest, `BELOW` the shoulders), turned as
 * it will go over the head, and the other hand closes on the loop's other
 * handle there by `ready`, without carrying it. Both hands guide the loop over
 * the head. If both grips cannot reach the nape together, the assisting hand
 * releases at `assistRelease` once the loop clears the head. At `strokeEnd` the
 * loop is worn on the partner's upper chest (the sternum region's bone) and the
 * carrying grip ends. Both arms are laid in one trajectory (`trajectoryArmGoal` with
 * `with`). Before any of it, the loop's inner half-breadth is checked against
 * the partner's head radius, and the hands' highest places, above the crown,
 * against the arm's reach from each shoulder, from the dresser's stance: chosen
 * as Vahrenkamp, Asfour and Dillmann 2013's Algorithm 1 tries base poses
 * (`AutoMovieMotionHumanTouchStance.choose`) between standing where it entered
 * and one adjustment step toward the hands' place at the crown
 * (`pickUpAdjust.stepped`), the first that clears it. A loop too narrow for the
 * head, or a crown neither stance clears (a standing tall partner), is refused
 * with the measure, so the partner bows or kneels. Down past the crown to a
 * seated partner's nape and chest the dresser hinges at the hips by the least
 * angle that keeps both wrists within their arms along the path
 * (`HumanTrunkPose`), as `dressPartner` reaches a kneeling crown.
 */
function planPlaceOverHead(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlaceOverHead>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanPlaceOverHead = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const side: AutoMovieHumanSide = p.side ?? "right";
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
  requireOtherPerformer(
    context.subject,
    p.partner,
    "a loop is set over another performer's head",
  );
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    p.prop,
  );
  function site(id: string): IAutoMovieAffordance {
    const found: IAutoMovieAffordance | undefined = held.affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: p.prop,
        reason: `${p.prop} declares no ${id} contact for a neck loop`,
        fix: "give the loop wear, front, opening, holdLeft and holdRight contacts",
      });
    return found;
  }

  // The handle the holding hand has: the one nearest its grip socket.
  const socket: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(held.frame.rotation),
    AutoMovieEngineVector3.scale(held.frame.position, -1),
  );
  const handles: readonly Handle[] = ["holdLeft", "holdRight"];
  const kept: Handle = handles.reduce(
    (a: Handle, b: Handle): Handle =>
      AutoMovieEngineVector3.distance(site(b).frame.translation, socket) <
      AutoMovieEngineVector3.distance(site(a).frame.translation, socket)
        ? b
        : a,
  );
  const taken: IAutoMovieAffordance = site(
    kept === "holdLeft" ? "holdRight" : "holdLeft",
  );

  // The partner where they are at the start, and the loop's path.
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const bones: IAutoMovieResolvedBones = partner.prepareBones()(context.offset);
  const loop: ReturnType<typeof context.prop> = context.prop(p.prop);
  // The loop's inside: its centre half the opening's length in from its
  // back edge, and its half-breadth.
  const opening: IAutoMovieAffordance = site("opening");
  const wear: IAutoMovieVector3 = site("wear").frame.translation;
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    opening.frame.translation,
    AutoMovieEngineQuaternion.rotateVector(opening.frame.rotation, {
      x: 0,
      y: (opening.height ?? 0) / 2,
      z: 0,
    }),
  );
  const inner: number = (opening.width ?? 0) / 2;
  const front: IAutoMovieVector3 = site("front").frame.translation;
  // The gripping hand lies its grip depth below the handle. Its fingers
  // clear the partner's chest by the audit's skin as the loop is worn.
  const clearance: number =
    AutoMovieEngineVector3.distance(
      humanHandPrepareOffset(body, side, "grip")().point,
      humanHandPrepareOffset(body, side, "palm")().point,
    ) + AutoMovieEngineFilmTolerance.SELF;
  const placement: IOverheadPlacement = prepareOverheadPath({
    wear,
    front,
    centre,
    halfBreadth: inner,
    body: partner.body,
    bones,
    clearance,
  });
  // The holding hand first presents the loop level before the chest,
  // turned as it will go over the head, where the other hand takes it:
  // its nearest edge `PRESENT` off the chest, `BELOW` the shoulders.
  const lead: IAutoMovieMotionHumanPosture = context.entry.posture;
  const presented: IAutoMovieRigidTransform = (() => {
    const rotation: IAutoMovieRigidTransform["rotation"] =
      placement.apex.rotation;
    const at: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: lead.root,
      yaw: lead.yaw,
    })({
      x: 0,
      y: body.measure.shoulderHeight - OVERHEAD_BELOW - lead.root.y,
      z:
        body.measure.chestDepth / 2 +
        OVERHEAD_PRESENT +
        (opening.height ?? 0) / 2,
    });
    return {
      position: AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineQuaternion.rotateVector(rotation, centre),
      ),
      rotation,
    };
  })();
  if (inner <= partner.body.measure.headRadius)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: p.prop,
      feasible: {
        kind: "range",
        minimum: partner.body.measure.headRadius,
        maximum: null,
        unit: "m",
      },
      reason: `the loop's inner half-breadth ${(inner * 1000).toFixed(0)} mm does not clear the partner's head radius ${(partner.body.measure.headRadius * 1000).toFixed(0)} mm`,
      fix: "use a longer or wider loop",
    });

  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  // Like Godot AnimationMixer's track cache, bind fixed targets before sampling.
  const holding: ReturnType<ReturnType<typeof prepareWornItemHolding>> =
    prepareWornItemHolding(
      body,
      side,
      held,
    )(AutoMovieMotionHumanBend.prepareHang(body, side)(entry));
  const grasping: ReturnType<ReturnType<typeof prepareWornItemGrasping>> =
    prepareWornItemGrasping(
      body,
      other,
      taken,
    )(AutoMovieMotionHumanBend.prepareHang(body, other)(entry));

  // The hands' highest places, above the crown, within each arm's reach.
  const pose: IAutoMovieResolvedBones = preparePoseBones(body)(
    context.entry.pose,
  );
  const path: IOverheadPath = placement.path(
    presented,
    placeOverHeadHandGap({
      body,
      shapes: loop.prop.shapes ?? [],
      wear,
      posture: entry,
      pose,
      side,
      other,
      holding,
      grasping,
      partner: { body: partner.body, bones },
    }),
  );
  const reach: number = body.measure.upperArm + body.measure.forearm;
  const shoulders: readonly AutoMovieHumanoidBone[] = [
    "leftUpperArm",
    "rightUpperArm",
  ];

  const { on, stance }: IOverheadStanceChoice = placeOverHeadStance({
    context,
    p,
    body,
    side,
    other,
    entry,
    pose,
    shoulders,
    reach,
    path,
    holding,
    grasping,
  });
  // Each hand's place before and after, and one clock.
  const frame: IAutoMovieMotionHumanFrame = {
    origin: entry.root,
    yaw: entry.yaw,
  };
  const leftOrigin: IAutoMovieMotionHumanArmTarget.IOrigin =
    prepareHumanArmTargetOrigin(body, "left", "grip")(pose, frame);
  const rightOrigin: IAutoMovieMotionHumanArmTarget.IOrigin =
    prepareHumanArmTargetOrigin(body, "right", "grip")(pose, frame);
  const holdOrigin: IAutoMovieMotionHumanArmTarget.IOrigin =
    side === "left" ? leftOrigin : rightOrigin;
  const graspOrigin: IAutoMovieMotionHumanArmTarget.IOrigin =
    side === "left" ? rightOrigin : leftOrigin;
  const holdStart: IAutoMovieVector3 =
    prepareHumanArmTargetPoint(holdOrigin)(entry);
  const graspStart: IAutoMovieVector3 =
    prepareHumanArmTargetPoint(graspOrigin)(entry);
  const prepare: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(graspStart, grasping(presented).point),
  );
  const phrase: IAutoMovieMotionClock = motionClockPhrase({
    prepare,
    attack: humanTimingTransport(path.length),
    hold: humanTimingSeconds("beat"),
    retract: humanTimingTransport(
      Math.max(
        AutoMovieEngineVector3.distance(holding(path.worn).point, holdStart),
        AutoMovieEngineVector3.distance(grasping(path.worn).point, graspStart),
      ),
    ),
  });
  const release: number | undefined =
    path.assistUntil === undefined
      ? undefined
      : prepareAssistRelease(phrase)(path.assistUntil);
  const clock: IAutoMovieMotionClock =
    release === undefined
      ? phrase
      : motionClock(phrase.end, [
          ...phrase.instants,
          { name: "assistRelease", time: release },
        ]);
  const { leaned, span }: IOverheadLean = placeOverHeadLean({
    context,
    body,
    side,
    other,
    stance,
    on,
    clock,
    leftOrigin,
    rightOrigin,
    path,
    holding,
    grasping,
  });
  // The partner's body is both arms' obstacle, the shoulders the hands
  // lower the loop onto their rests, read at every planned second.
  const cleared: IAutoMovieMotionHumanActionPlan = placeOverHeadPartner(
    body,
    leaned,
    partner,
    context.offset,
  );
  const assisted: IAutoMovieMotionHumanArmPlanned.ISpan =
    release === undefined ? span : { ...span, relax: release };
  const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context,
    plan: cleared,
    side,
    span,
    grasp: ["hand", "lowerArm"],
    with: [
      {
        side: other,
        span: assisted,
        grasp: ["hand", "lowerArm"],
      },
    ],
  });
  const worn: number = clock.time("strokeEnd") / clock.end;
  return mapHumanActionPlan(traced, (plan) => ({
    ...plan,
    contacts: [
      ...plan.contacts,
      {
        part: side === "left" ? "leftHand" : "rightHand",
        kind: "grip",
        start: 0,
        end: worn,
        support: { kind: "prop", subject: p.prop },
      },
      {
        part: other === "left" ? "leftHand" : "rightHand",
        kind: "grip",
        start: clock.time("ready") / clock.end,
        end: release === undefined ? worn : release / clock.end,
        support: { kind: "prop", subject: p.prop, carries: false },
      },
    ],
    wears: [
      ...(plan.wears ?? []),
      {
        prop: p.prop,
        bone: partner.body.surfaces.regions.sternum.bone,
        start: worn,
        wearer: p.partner,
      },
    ],
  }));
}

/**
 * Locate the path's release key on the monotone minimum-jerk stroke clock.
 */
function prepareAssistRelease(
  clock: IAutoMovieMotionClock,
): (ratio: number) => number {
  const progress: (t: number) => number = clock.ratio(
    "strokeStart",
    "strokeEnd",
  );
  const start: number = clock.time("strokeStart");
  const end: number = clock.time("strokeEnd");
  return (ratio: number): number => {
    let lo: number = start;
    let hi: number = end;
    for (let i: number = 0; i < 40; ++i) {
      const mid: number = (lo + hi) / 2;
      if (progress(mid) < ratio) lo = mid;
      else hi = mid;
    }
    return hi;
  };
}

/**
 * The handle names a neck loop declares.
 */
type Handle = "holdLeft" | "holdRight";
