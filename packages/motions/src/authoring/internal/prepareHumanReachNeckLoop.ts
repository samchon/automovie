import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { joinHumanParts } from "../../compose/prepared/joinHumanParts";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { placeOverHeadHandGap } from "../../dressing/internal/placeOverHeadHandGap";
import { placeOverHeadPath } from "../../dressing/internal/placeOverHeadPath";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { requireOtherPerformer } from "../../touch/internal/requireOtherPerformer";
import { AutoMovieMotionHumanCustody } from "../AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../AutoMovieMotionHumanPhases";
import { prepareHumanOverHeadBrace } from "./prepareHumanOverHeadBrace";
import { prepareHumanOverHeadClearance } from "./prepareHumanOverHeadClearance";
import type { IHumanOverHeadMeasure } from "./prepareHumanReachOverHead";

/** Measure the prepared passage on the same displayed entry and recipient. */
export function measureHumanReachNeckLoop(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPlaceOverHead.IMeasure,
): IHumanOverHeadMeasure {
  const { path, lowering }: ILoopCourse = course(context, props);
  const lifted: number = humanTimingTransport(path.lengths[0]!);
  const placed: number = lifted + humanTimingTransport(lowering);
  return { lifted, placed, release: placed + humanTimingSeconds("brief") };
}

/** Carry the ring on a fixed, certified course and transfer it to the wearer. */
export function prepareHumanReachNeckLoop<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPlaceOverHead.IReach<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const lifted: number = props.phases.time(props.times.lifted);
  const placed: number = props.phases.time(props.times.placed);
  const release: number = props.phases.time(props.times.release);
  if (
    lifted <= 0 || placed <= lifted || release < placed || release > props.phases.end
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: [lifted, placed, release],
      reason: "the loop must lift, descend, then release within the action",
      fix: "give separate times for the lift and descent and a release after placement",
    });
  const route: ILoopCourse = course(context, props);
  const releasedEarly: boolean = route.path.released;
  const duration: number = placed - lifted;
  const clearSeconds: number = (duration * route.path.lengths[1]!) / route.lowering;
  const rest: number = duration - clearSeconds;
  const slide: number = releasedEarly
    ? 0
    : (duration * route.path.lengths[2]!) / route.lowering;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: lifted, fixed: true, event: false },
      { name: "lifted", length: clearSeconds, fixed: true, event: false },
      {
        name: "cleared",
        length: releasedEarly ? rest : slide,
        fixed: true,
        event: false,
      },
      {
        name: "nape",
        length: releasedEarly ? 0 : rest - slide,
        fixed: true,
        event: false,
      },
      { name: "placed", length: release - placed, fixed: true, event: false },
      {
        name: "release",
        length: props.phases.end - release,
        fixed: true,
        event: false,
      },
    ],
  });
  const poses: readonly IAutoMovieRigidTransform[] = route.path.frames;
  const bearing: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.share(context, {
    phases,
    prop: props.prop,
    frame: { type: "world", transform: IDENTITY },
    recourse: [],
    holders: [
      { side: route.side, site: route.hold.id, end: "release" },
      {
        side: route.other,
        site: route.brace.id,
        ...(route.bothHeld ? {} : { start: "lifted" }),
        end: releasedEarly ? "cleared" : "release",
      },
    ],
    path: [
      { time: "start", pose: poses[0]! },
      { time: "lifted", pose: poses[1]! },
      { time: "cleared", pose: poses[2]! },
      ...(releasedEarly ? [] : [{ time: "nape" as const, pose: poses[3]! }]),
      { time: "placed", pose: poses.at(-1)! },
    ],
  });
  return joinHumanParts([
    ...(route.bothHeld
      ? []
      : [prepareHumanOverHeadBrace(context, route.other, poses[1]!, lifted, bearing)]),
    bearing,
    prepareHumanPart({
      events: [
        { name: "lifted", time: lifted },
        ...(releasedEarly
          ? [{ name: "assistRelease", time: phases.time("cleared") }]
          : []),
        { name: "placed", time: placed },
        { name: "release", time: release },
      ],
      wears: [{
        prop: props.prop,
        bone: route.seat,
        start: release / props.phases.end,
        wearer: props.partner,
      }],
    }),
  ]);
}

interface ILoopCourse {
  path: placeOverHeadPath.IStops;
  lowering: number;
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;
  hold: IAutoMovieAffordance;
  brace: IAutoMovieAffordance;
  bothHeld: boolean;
  seat: AutoMovieHumanoidBone;
}

/**
 * Reuse the crown, neck and nape course and both grip witnesses from the
 * former `dressing/internal/placeOverHead.ts` at 40279a63a. Certify the
 * origin interpolation the prepared custody track actually displays.
 */
function course(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPlaceOverHead.IMeasure,
): ILoopCourse {
  requireOtherPerformer(
    context.subject,
    props.partner,
    "a neck loop needs another performer as the wearer",
  );
  const side: AutoMovieHumanSide = props.side ?? "right";
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(context, side, props.prop);
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes ?? [];
  if (
    shapes.length === 0 || reader.prop.hasArticulations === true || reader.prop.soft !== undefined
  )
    throw wardrobeHands.refusal("opening", props.prop, "the loop needs collision shapes and a fixed aperture");
  if (context.beneath?.length)
    throw wardrobeHands.refusal("base", context.subject, "the dresser's base must stay fixed during the overhead passage");
  const opening: IAutoMovieAffordance = wardrobeHands.site(reader.prop, "opening", "aperture");
  const centre: IAutoMovieVector3 = wardrobeHands.middle(opening).position;
  const wear: IAutoMovieVector3 = wardrobeHands.site(reader.prop, "wear", "socket").frame.translation;
  const front: IAutoMovieVector3 = wardrobeHands.site(reader.prop, "front", "socket").frame.translation;
  const left: IAutoMovieAffordance = wardrobeHands.site(reader.prop, "holdLeft", "handle");
  const right: IAutoMovieAffordance = wardrobeHands.site(reader.prop, "holdRight", "handle");
  const inner: number = opening.width! / 2;
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(props.partner);
  if (!(inner > partner.body.measure.headRadius))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "opening",
      value: inner,
      feasible: { kind: "range", minimum: partner.body.measure.headRadius, maximum: null, unit: "m" },
      reason: "the loop's inner half-breadth does not clear the wearer's head radius",
      fix: "use a wider loop",
    });
  const otherHeld: string | undefined = context.entry.holds[other];
  if (otherHeld !== undefined && otherHeld !== props.prop)
    throw wardrobeHands.refusal("side", other, "free the assisting hand before lifting the loop");
  const socket: IAutoMovieVector3 = AutoMovieEngineRigidTransform.inverse(held.frame).position;
  const leftKept: boolean =
    AutoMovieEngineVector3.distance(left.frame.translation, socket) <
    AutoMovieEngineVector3.distance(right.frame.translation, socket);
  const hold: IAutoMovieAffordance = leftKept ? left : right;
  const brace: IAutoMovieAffordance = leftKept ? right : left;
  const entry: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const bothHeld: boolean = otherHeld === props.prop;
  const relative = AutoMovieEngineRigidTransform.prepareRelative(entry);
  const carrying: IAutoMovieRigidTransform = relative(wrist(context, side));
  const assisting: IAutoMovieMotionHumanGrip.IHeld | undefined = bothHeld
    ? undefined
    : AutoMovieMotionHumanGrip.prepareAt({
        ...context,
        prop: (): IAutoMovieMotionHumanPropReader => ({ prop: reader.prop, frame: () => IDENTITY }),
      }, {
        side: other,
        target: { type: "site", entity: props.prop, site: brace.id },
      })(0);
  const support: IAutoMovieRigidTransform = assisting === undefined
    ? relative(wrist(context, other))
    : { position: assisting.goal.point, rotation: assisting.goal.rotation! };
  const pose: IAutoMovieResolvedBones = preparePoseBones(context.body)(context.entry.pose);
  const bones: IAutoMovieResolvedBones = partner.prepareBones()(context.offset);
  const handGap: placeOverHeadPath.IHandGap = placeOverHeadHandGap({
    body: context.body,
    shapes,
    wear,
    posture: context.entry.posture,
    pose,
    side,
    other,
    holding: target(carrying),
    grasping: target(support),
    ...(assisting === undefined
      ? { assistingFromEntry: true }
      : { assistingFingers: assisting.closure.joints }),
    partner: { body: partner.body, bones },
  });
  const clearance: number = AutoMovieEngineVector3.distance(
    HumanHand.prepareOffset(context.body, side, "grip")().point,
    HumanHand.prepareOffset(context.body, side, "palm")().point,
  ) + AutoMovieEngineFilmTolerance.SELF;
  const actor: placeOverHeadPath.ISweep = prepareHumanOverHeadClearance(
    shapes, prepareHumanCollidersPlaced(context.body, RECEIVING)(pose),
  );
  const sweeps: placeOverHeadPath.IHandGapSweeps = handGap.sweeps!;
  const phases: Record<Parameters<placeOverHeadPath.AdmitSpan>[0], placeOverHeadPath.ISweep> = {
    lift: bothHeld ? sweeps.assisted : sweeps.approaching,
    lower: sweeps.assisted,
    assistedSeat: sweeps.seating,
    carriedSeat: sweeps.carried,
  };
  const admit: placeOverHeadPath.AdmitSpan = (phase, from, to): boolean =>
    placeOverHeadPath.clearsOriginSpan(from, to, phases[phase], AutoMovieEngineFilmTolerance.SELF) &&
    placeOverHeadPath.clearsOriginSpan(from, to, actor, -AutoMovieEngineFilmTolerance.RIGID);
  const path: placeOverHeadPath.IStops = placeOverHeadPath.prepare({
    wear, front, centre, halfBreadth: inner, body: partner.body, bones, clearance,
  }).stops(entry, handGap, admit);
  const lowering: number = path.lengths.slice(1).reduce((sum, distance) => sum + distance, 0);
  return {
    path, lowering, side, other, hold, brace, bothHeld,
    seat: partner.body.surfaces.regions.sternum.bone,
  };
}

/** Read the wrist already carrying the prop, in world space. */
function wrist(context: IAutoMovieMotionHumanActionContext, side: AutoMovieHumanSide): IAutoMovieRigidTransform {
  return AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: `${side}Hand` },
  })(0);
}

/** Bind the same wrist that the custody track places from a prop frame. */
function target(local: IAutoMovieRigidTransform): placeOverHeadHandGap.Target {
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanArmTarget.ITarget => {
    const { position, rotation }: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(frame)(local);
    return { surface: "wrist", shape: "relaxed", offset: ZERO, point: position, rotation, bend: position };
  };
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieRigidTransform = { position: ZERO, rotation: AutoMovieEngineQuaternion.identity() };
const RECEIVING: readonly AutoMovieHumanoidBone[] = [
  "head", "neck", "chest", "upperChest", "leftShoulder", "rightShoulder",
];
