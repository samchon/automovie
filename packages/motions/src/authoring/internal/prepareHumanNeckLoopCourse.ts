import {
  AutoMovieEngineFilmTolerance,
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
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { placeOverHeadHandGap } from "../../internal/apparel/overhead/placeOverHeadHandGap";
import type { AdmitOverheadSpan } from "../../internal/apparel/overhead/AdmitOverheadSpan";
import type { IOverheadHandGap } from "../../internal/apparel/overhead/IOverheadHandGap";
import type { IOverheadHandGapSweeps } from "../../internal/apparel/overhead/IOverheadHandGapSweeps";
import type { IOverheadStops } from "../../internal/apparel/overhead/IOverheadStops";
import type { IOverheadSweep } from "../../internal/apparel/overhead/IOverheadSweep";
import { clearsOverheadOriginSpan } from "../../internal/apparel/overhead/clearsOverheadOriginSpan";
import { prepareOverheadPath } from "../../internal/apparel/overhead/prepareOverheadPath";
import { wardrobeOpeningMidpoint } from "../../internal/apparel/hands/wardrobeOpeningMidpoint";
import { createWardrobeRefusal } from "../../internal/apparel/hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../../internal/apparel/hands/readWardrobeAffordance";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { requireOtherPerformer } from "../../internal/partner-contact/requireOtherPerformer";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../AutoMovieMotionHumanGrip";
import { HUMAN_NECK_LOOP_IDENTITY as IDENTITY } from "../../internal/apparel/overhead/HUMAN_NECK_LOOP_IDENTITY";
import type { IHumanNeckLoopCourse as ILoopCourse } from "../../internal/apparel/overhead/IHumanNeckLoopCourse";
import { prepareHumanOverHeadClearance } from "../../internal/apparel/overhead/prepareHumanOverHeadClearance";
import type { ReadOverheadHandGapTarget } from "../../internal/apparel/overhead/ReadOverheadHandGapTarget";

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
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    props.prop,
  );
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes ?? [];
  if (
    shapes.length === 0 || reader.prop.hasArticulations === true || reader.prop.soft !== undefined
  )
    throw createWardrobeRefusal("opening", props.prop, "the loop needs collision shapes and a fixed aperture");
  if (context.beneath?.length)
    throw createWardrobeRefusal("base", context.subject, "the dresser's base must stay fixed during the overhead passage");
  const opening: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "opening",
    "aperture",
  );
  const centre: IAutoMovieVector3 = wardrobeOpeningMidpoint(opening).position;
  const wear: IAutoMovieVector3 = readWardrobeAffordance(
    reader.prop,
    "wear",
    "socket",
  ).frame.translation;
  const front: IAutoMovieVector3 = readWardrobeAffordance(
    reader.prop,
    "front",
    "socket",
  ).frame.translation;
  const left: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "holdLeft",
    "handle",
  );
  const right: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "holdRight",
    "handle",
  );
  const inner: number = opening.width! / 2;
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    props.partner,
  );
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
    throw createWardrobeRefusal("side", other, "free the assisting hand before lifting the loop");
  const socket: IAutoMovieVector3 = AutoMovieEngineRigidTransform.inverse(
    held.frame,
  ).position;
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
  const pose: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    context.entry.pose,
  );
  const bones: IAutoMovieResolvedBones = partner.prepareBones()(context.offset);
  const handGap: IOverheadHandGap = placeOverHeadHandGap({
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
  const actor: IOverheadSweep = prepareHumanOverHeadClearance(
    shapes,
    prepareHumanCollidersPlaced(context.body, RECEIVING)(pose),
  );
  const sweeps: IOverheadHandGapSweeps = handGap.sweeps!;
  const phases: Record<Parameters<AdmitOverheadSpan>[0], IOverheadSweep> = {
    lift: bothHeld ? sweeps.assisted : sweeps.approaching,
    lower: sweeps.assisted,
    assistedSeat: sweeps.seating,
    carriedSeat: sweeps.carried,
  };
  const admit: AdmitOverheadSpan = (phase, from, to): boolean =>
    clearsOverheadOriginSpan(from, to, phases[phase], AutoMovieEngineFilmTolerance.SELF) &&
    clearsOverheadOriginSpan(from, to, actor, -AutoMovieEngineFilmTolerance.RIGID);
  const path: IOverheadStops = prepareOverheadPath({
    wear, front, centre, halfBreadth: inner, body: partner.body, bones, clearance,
  }).stops(entry, handGap, admit);
  const lowering: number = path.lengths.slice(1).reduce(
    (sum, distance) => sum + distance,
    0,
  );
  return {
    path,
    lowering,
    side,
    other,
    hold,
    brace,
    bothHeld,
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
function target(local: IAutoMovieRigidTransform): ReadOverheadHandGapTarget {
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanArmTarget.ITarget => {
    const { position, rotation }: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(frame)(local);
    return {
      surface: "wrist",
      shape: "relaxed",
      offset: IDENTITY.position,
      point: position,
      rotation,
      bend: position,
    };
  };
}

const RECEIVING: readonly AutoMovieHumanoidBone[] = [
  "head",
  "neck",
  "chest",
  "upperChest",
  "leftShoulder",
  "rightShoulder",
];

export { course as prepareHumanNeckLoopCourse };
