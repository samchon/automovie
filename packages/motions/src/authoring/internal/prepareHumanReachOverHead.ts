import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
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
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMoviePhysicalShape,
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
import { prepareReadPreparedRotation } from "../../perform/internal/readPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/readPreparedVector";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareAlignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";
import { AutoMovieMotionHumanCustody } from "../AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../AutoMovieMotionHumanReach";
import { custodySiteExtent } from "./custodySiteExtent";
import { prepareCustodyShare } from "./prepareCustodyShare";
import {
  measureHumanReachRemoveHelmet,
  prepareHumanReachHelmetCapture,
} from "./prepareHumanReachRemoveHelmet";

export type HumanOverHeadInput = Omit<
  IAutoMovieMotionHumanReach.IOverHead<string>,
  "phases" | "times"
>;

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
  props: IAutoMovieMotionHumanReach.IOverHead<Instant>,
): IAutoMovieMotionHumanPreparedPart {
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
    ...(route.bothHeld ? [] : [braceApproach(context, route, lifted, bearing)]),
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
  props: HumanOverHeadInput,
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
  const clears = prepareShellClearance(reader.prop.shapes ?? [], [...actor, ...receiving]);
  if (!clears(entry, lifted) || !clears(lifted, placed))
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

/** Bring a free hand to the wall at the apex before the rigid grip takes over. */
function braceApproach(
  context: IAutoMovieMotionHumanActionContext,
  route: IOverHeadRoute,
  lifted: number,
  bearing: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "approach", length: lifted, fixed: true, event: false }],
  });
  const held: IAutoMovieMotionHumanPreparedLimb = bearing.tracks.find(
    (track): track is IAutoMovieMotionHumanPreparedLimb =>
      track.type === "limb" && track.limb === `${route.other}Arm`,
  )!;
  const rest = HumanHand.prepareOffset(context.body, route.other, "wrist")();
  const socket = prepareAlignHumanHandSurface({
    normal: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: 1 },
  })(rest);
  const wrist: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(route.lifted)({
      position: prepareReadPreparedVector(held.position)(lifted),
      rotation: prepareReadPreparedRotation(held.rotation)(lifted),
    });
  return AutoMovieMotionHumanReach.arm(context, {
    phases,
    side: route.other,
    recourse: [],
    stages: [{
      type: "goal",
      start: "end",
      touch: true,
      goal: {
        effector: { type: "hand", side: route.other, surface: "wrist" },
        target: {
          type: "world",
          transform: {
            position: wrist.position,
            rotation: AutoMovieEngineQuaternion.multiply(wrist.rotation, socket),
          },
        },
      },
    }],
  });
}

/** Certify the shell's two minimum-jerk spans with the neck-loop sweep bound. */
function prepareShellClearance(
  shapes: readonly IAutoMoviePhysicalShape[],
  obstacles: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): (from: IAutoMovieRigidTransform, to: IAutoMovieRigidTransform) => boolean {
  const witnesses = shapes.flatMap((shape) => obstacles.flatMap(({ pose, shapes }) =>
    shapes.map((obstacle) => ({
      pose,
      distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(shape, obstacle),
    })),
  ));
  const radius: number = Math.max(0, ...shapes.map((shape): number => {
    const { min, max } = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(IDENTITY);
    return Math.hypot(
      Math.max(Math.abs(min.x), Math.abs(max.x)),
      Math.max(Math.abs(min.y), Math.abs(max.y)),
      Math.max(Math.abs(min.z), Math.abs(max.z)),
    );
  }));
  return (from, to): boolean => {
    const point = AutoMovieEngineVector3.prepareLerp(from.position, to.position);
    const rotate = AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
    const travel: number = AutoMovieEngineVector3.distance(from.position, to.position) +
      radius * AutoMovieEngineQuaternion.angle(from.rotation, to.rotation);
    return placeOverHeadPath.clearsSweep((ratio: number): number => {
      const frame: IAutoMovieRigidTransform = { position: point(ratio), rotation: rotate(ratio) };
      let gap: number = Infinity;
      for (const { pose, distance } of witnesses) gap = Math.min(gap, distance(frame, pose));
      return gap;
    }, travel, -AutoMovieEngineFilmTolerance.RIGID);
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
