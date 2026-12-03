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
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_REACH_OPPOSED } from "../../compose/internal/HUMAN_REACH_OPPOSED";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { joinHumanParts } from "../../compose/prepared/joinHumanParts";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { placeOverHeadPath } from "../../dressing/internal/placeOverHeadPath";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { AutoMovieMotionHumanCustody } from "../AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../AutoMovieMotionHumanPhases";
import { custodySiteExtent } from "./custodySiteExtent";
import { prepareCustodyShare } from "./prepareCustodyShare";
import { prepareHumanOverHeadBrace } from "./prepareHumanOverHeadBrace";
import { prepareHumanOverHeadClearance } from "./prepareHumanOverHeadClearance";
import { measureHumanReachNeckLoop, prepareHumanReachNeckLoop } from "./prepareHumanReachNeckLoop";
import {
  measureHumanReachRemoveHelmet,
  prepareHumanReachHelmetCapture,
} from "./prepareHumanReachRemoveHelmet";

export type RigidOverHeadInput = Omit<
  IAutoMovieMotionHumanReach.IOverHead<string>,
  "phases" | "times"
>;
export type HumanOverHeadInput = RigidOverHeadInput | IAutoMovieMotionHumanPlaceOverHead.IMeasure;

/** Recommended seconds from the start of a rigid overhead placement. */
export interface IHumanOverHeadMeasure {
  lifted: number;
  placed: number;
  release: number;
}

/** Size the staged rigid-shell route before laying out the action phases. */
export function measureHumanReachOverHead(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanOverHeadInput,
): IHumanOverHeadMeasure {
  if ("type" in props) return measureHumanReachNeckLoop(context, props);
  if (props.direction === "off") return measureHumanReachRemoveHelmet(context, props);
  const { entry, lifted, placed }: IOverHeadRoute = prepareRoute(context, props);
  const raised: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(entry.position, lifted.position),
  );
  const landed: number = raised + humanTimingTransport(
    AutoMovieEngineVector3.distance(lifted.position, placed.position),
  );
  return { lifted: raised, placed: landed, release: landed + humanTimingSeconds("brief") };
}

/** Lift a held shell with its other side braced before seating it on the crown. */
export function prepareHumanReachOverHead<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IOverHead<Instant> | IAutoMovieMotionHumanPlaceOverHead.IReach<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  if ("type" in props) return prepareHumanReachNeckLoop(context, props);
  if (props.direction === "off") return removeHelmet(context, props);
  const lifted: number = props.phases.time(props.times.lifted);
  const placed: number = props.phases.time(props.times.placed);
  const release: number = props.phases.time(props.times.release);
  if (lifted <= 0 || placed <= lifted || release < placed || release > props.phases.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: [lifted, placed, release],
      reason: "the shell must lift, descend, then release within the action",
      fix: "order lifted, placed and release, with time for the lift and descent",
    });
  const route: IOverHeadRoute = prepareRoute(context, props);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "lift", length: lifted, fixed: true, event: false },
      { name: "lifted", length: placed - lifted, fixed: true, event: false },
      { name: "placed", length: release - placed, fixed: true, event: false },
      { name: "release", length: props.phases.end - release, fixed: true, event: false },
    ],
  });
  const bearing: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.share(context, {
    phases,
    prop: props.prop,
    frame: { type: "world", transform: IDENTITY },
    holders: [
      { side: route.side, site: route.hold.id, end: "release" },
      {
        side: route.other, site: route.brace.id,
        ...(route.bothHeld ? {} : { start: "lifted" }),
        end: "release",
      },
    ],
    path: [
      { time: "start", pose: route.entry },
      { time: "lifted", pose: route.lifted },
      { time: "placed", pose: route.placed },
    ],
  });
  return joinHumanParts([
    ...(route.bothHeld ? [] : [prepareHumanOverHeadBrace(context, route.other, route.lifted, lifted, bearing)]),
    bearing,
    prepareHumanPart({
      events: [
        { name: "lifted", time: lifted },
        { name: "placed", time: placed },
        { name: "release", time: release },
      ],
      wears: [{
        prop: props.prop, bone: "head", start: release / props.phases.end,
        ...(props.partner === undefined ? {} : { wearer: props.partner }),
      }],
    }),
  ]);
}

/** Start the rigid course exactly where the two fitted hands take the shell. */
function removeHelmet<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IOverHead<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const route: ReturnType<typeof prepareHumanReachHelmetCapture> =
    prepareHumanReachHelmetCapture(context, props);
  const bearing: IAutoMovieMotionHumanPreparedPart = prepareCustodyShare(context, {
    phases: props.phases,
    prop: props.prop,
    frame: { type: "world", transform: IDENTITY },
    holders: [
      { side: "left", site: route.brace.id, start: props.times.placed },
      { side: "right", site: route.hold.id, start: props.times.placed },
    ],
    path: [
      { time: props.times.placed, pose: route.seated },
      { time: props.times.lifted, pose: route.raised },
    ],
  }, route);
  return {
    ...bearing,
    events: [
      { name: "capture", time: route.capture },
      { name: "lifted", time: route.lifted },
      { name: "carried", time: route.carried },
    ],
  };
}

/**
 * Bind the shell, the two side walls and the receiver's displayed crown.
 *
 * Source: packages/motions/src/dressing/internal/dress.ts and
 * placeOverHeadPath.ts at eb9a001caed3a263b994c92a27c0cd49d8ac988f.
 * The existing side-wall grasp and crown-normal descent drive both wrists.
 */
function prepareRoute(
  context: IAutoMovieMotionHumanActionContext,
  props: RigidOverHeadInput,
): IOverHeadRoute {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const sites: readonly IAutoMovieAffordance[] = reader.prop.affordances ?? [];
  const wear: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === props.wear && site.kind === "socket");
  const hold: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === "hold" && site.kind === "handle");
  const brace: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === "brace" && site.kind === "handle");
  if (wear === undefined || hold === undefined || brace === undefined)
    throw refuseWear(props.wear, "the rigid shell needs a wear socket and hold and brace side walls");
  const side: AutoMovieHumanSide =
    context.entry.holds.right === props.prop ? "right" : "left";
  if (context.entry.holds[side] !== props.prop)
    throw refuseWear(props.prop, "take one side wall of the shell before lifting it");
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const entry: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const world = AutoMovieEngineRigidTransform.preparePoint(entry);
  const hand: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: `${side}Hand` },
  })(0).position;
  const heldBrace: boolean =
    AutoMovieEngineVector3.distance(hand, world(brace.frame.translation)) <
    AutoMovieEngineVector3.distance(hand, world(hold.frame.translation));
  const own: boolean = props.partner === undefined || props.partner === context.subject;
  const partner = own ? undefined : context.performer(props.partner!);
  const crown: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: "crown", ...(own ? {} : { entity: props.partner! }) },
  })(0);
  const placed: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareParent(wardrobeHands.frame(wear))({
      position: crown.position,
      rotation: AutoMovieEngineQuaternion.multiply(crown.rotation, HUMAN_REACH_OPPOSED),
    });
  // The wear socket's inward +Y measures the shell above its rim.
  const depth: number = custodySiteExtent(reader.prop, wear.frame, "above");
  const upward: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(crown.rotation, { x: 0, y: 1, z: 0 });
  const lifted: IAutoMovieRigidTransform = {
    rotation: placed.rotation,
    position: AutoMovieEngineVector3.add(
      placed.position,
      AutoMovieEngineVector3.scale(upward, depth + AutoMovieEngineFilmTolerance.SITE),
    ),
  };
  const actor: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(context.body, UPPER)(
      preparePoseBones(context.body, UPPER)(context.entry.pose),
    );
  const receiving: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    partner === undefined
      ? []
      : prepareHumanCollidersPlaced(partner.body, UPPER)(
          partner.prepareBones(UPPER)(context.offset),
        );
  const sweep: placeOverHeadPath.ISweep = prepareHumanOverHeadClearance(reader.prop.shapes ?? [], [...actor, ...receiving]);
  const clearance: number = -AutoMovieEngineFilmTolerance.RIGID;
  if (!placeOverHeadPath.clearsOriginSpan(entry, lifted, sweep, clearance) ||
      !placeOverHeadPath.clearsOriginSpan(lifted, placed, sweep, clearance))
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "prop",
      value: props.prop,
      reason: "the rigid shell's route intersects the head or upper body",
      fix: "present the shell farther out, lower the recipient's head or use a shell that fits",
    });
  return {
    entry, lifted, placed, side, other,
    hold: heldBrace ? brace : hold,
    brace: heldBrace ? hold : brace,
    bothHeld: context.entry.holds[other] === props.prop,
  };
}

function refuseWear(value: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance", axis: "wear", value, reason,
    fix: "use a held rigid shell with a compatible wear socket and both side walls",
  });
}

interface IOverHeadRoute {
  entry: IAutoMovieRigidTransform;
  lifted: IAutoMovieRigidTransform;
  placed: IAutoMovieRigidTransform;
  side: AutoMovieHumanSide;
  other: AutoMovieHumanSide;
  hold: IAutoMovieAffordance;
  brace: IAutoMovieAffordance;
  bothHeld: boolean;
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const UPPER: readonly AutoMovieHumanoidBone[] = ["head", "neck", "chest", "upperChest"];
