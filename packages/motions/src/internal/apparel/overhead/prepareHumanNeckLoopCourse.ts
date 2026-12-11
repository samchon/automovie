import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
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

import { AutoMovieMotionHumanGrip } from "../../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { motionHumanHeld } from "../../compose/motionHumanHeld";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { requireOtherPerformer } from "../../partner-contact/requireOtherPerformer";
import { createWardrobeRefusal } from "../hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../hands/readWardrobeAffordance";
import { wardrobeOpeningMidpoint } from "../hands/wardrobeOpeningMidpoint";
import type { AdmitOverheadSpan } from "./AdmitOverheadSpan";
import { HUMAN_NECK_LOOP_IDENTITY as IDENTITY } from "./HUMAN_NECK_LOOP_IDENTITY";
import type { IHumanNeckLoopCourse as ILoopCourse } from "./IHumanNeckLoopCourse";
import type { IOverheadHandGap } from "./IOverheadHandGap";
import type { IOverheadHandGapSweeps } from "./IOverheadHandGapSweeps";
import type { IOverheadStops } from "./IOverheadStops";
import type { IOverheadSweep } from "./IOverheadSweep";
import { clearsOverheadOriginSpan } from "./clearsOverheadOriginSpan";
import { placeOverHeadHandGap } from "./placeOverHeadHandGap";
import { RECEIVING } from "./prepare-human-neck-loop-course/RECEIVING";
import { target } from "./prepare-human-neck-loop-course/target";
import { wrist } from "./prepare-human-neck-loop-course/wrist";
import { prepareHumanOverHeadClearance } from "./prepareHumanOverHeadClearance";
import { prepareOverheadPath } from "./prepareOverheadPath";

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
  if (inner <= partner.body.measure.headRadius)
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
    humanHandPrepareOffset(context.body, side, "grip")().point,
    humanHandPrepareOffset(context.body, side, "palm")().point,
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
  const admit: AdmitOverheadSpan = (phase, from, to, onRefusal): boolean => {
    function clears(surface: string, sweep: IOverheadSweep, minimum: number): boolean {
      return clearsOverheadOriginSpan(from, to, sweep, minimum,
        (ratio: number, gap: number): void => onRefusal?.(surface, ratio, gap, minimum));
    }
    return clears("wearer's body against the loop and carrying hands", phases[phase], AutoMovieEngineFilmTolerance.SELF) &&
      clears("dresser's body against the loop", actor, -AutoMovieEngineFilmTolerance.RIGID);
  };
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

export { course as prepareHumanNeckLoopCourse };
