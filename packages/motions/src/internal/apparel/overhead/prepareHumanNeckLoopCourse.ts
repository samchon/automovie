import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGripAt } from "../../grip/prepareGripAt";
import { prepareHumanColliderPlacementPlace } from "../../collider-placement/prepareHumanColliderPlacementPlace";
import { readMotionHumanHeld } from "../../compose/readMotionHumanHeld";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanSide } from "../../motion-compiler/composition/readHumanSide";
import { requireOtherPerformer } from "../../partner-contact/requireOtherPerformer";
import { readWardrobeAffordance } from "../hands/readWardrobeAffordance";
import { wardrobeFinding } from "../hands/wardrobeFinding";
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
import { readOverheadDresser } from "./prepare-human-neck-loop-course/readOverheadDresser";
import { readOverheadRecipient } from "./prepare-human-neck-loop-course/readOverheadRecipient";
import { target } from "./prepare-human-neck-loop-course/target";
import { wrist } from "./prepare-human-neck-loop-course/wrist";
import { prepareHumanOverHeadClearance } from "./prepareHumanOverHeadClearance";
import { prepareOverheadPath } from "./prepareOverheadPath";

/**
 * Reuse the crown, neck and nape course and both grip witnesses from the
 * former `dressing/internal/placeOverHead.ts` at 40279a63a. Certify the
 * origin interpolation the prepared custody track actually displays.
 */
function course<T>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPlaceOverHead.IMeasure,
  fit: (route: ILoopCourse) => IAutoMovieResult<T, IAutoMovieMotionError, null>,
): IAutoMovieResult<T, IAutoMovieMotionError, null> {
  const distinct: ReturnType<typeof requireOtherPerformer> = requireOtherPerformer(
    context.subject,
    props.partner,
    "a neck loop needs another performer as the wearer",
    context.offset,
  );
  if (!distinct.success) return distinct;
  const holding: ReturnType<typeof readHumanSide> =
    props.side === undefined
      ? readHumanSide(context, {
          type: "holder",
          prop: props.prop,
          otherwise: { type: "dominant", limb: "hand" },
        }, "side")
      : { success: true, value: props.side };
  if (!holding.success) return holding;
  const side: AutoMovieHumanSide = holding.value;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const retained: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    context,
    side,
    props.prop,
  );
  if (!retained.success) return retained;
  const held: IAutoMovieMotionHumanHeld.IHeld = retained.value;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const shapes: readonly IAutoMoviePhysicalShape[] = reader.prop.shapes ?? [];
  if (
    shapes.length === 0 ||
      reader.prop.hasArticulations === true ||
      reader.prop.soft !== undefined
  )
    return refuseHumanMotion(wardrobeFinding("opening", props.prop, "the loop needs collision shapes and a fixed aperture"));
  if (context.beneath?.length)
    return refuseHumanMotion(wardrobeFinding("base", context.subject, "the dresser's base must stay fixed during the overhead passage"));
  const admitted: ReturnType<typeof readWardrobeAffordance> =
    readWardrobeAffordance(reader.prop, "opening", "aperture");
  if (!admitted.success) return admitted;
  const opening: IAutoMovieAffordance = admitted.value;
  const midpoint: ReturnType<typeof wardrobeOpeningMidpoint> = wardrobeOpeningMidpoint(
    opening,
  );
  if (!midpoint.success) return midpoint;
  const centre: IAutoMovieVector3 = midpoint.value.position;
  const worn: ReturnType<typeof readWardrobeAffordance> =
    readWardrobeAffordance(reader.prop, "wear", "socket");
  if (!worn.success) return worn;
  const wear: IAutoMovieVector3 = worn.value.frame.translation;
  const facing: ReturnType<typeof readWardrobeAffordance> =
    readWardrobeAffordance(reader.prop, "front", "socket");
  if (!facing.success) return facing;
  const front: IAutoMovieVector3 = facing.value.frame.translation;
  const heldLeft: ReturnType<typeof readWardrobeAffordance> =
    readWardrobeAffordance(reader.prop, "holdLeft", "handle");
  if (!heldLeft.success) return heldLeft;
  const heldRight: ReturnType<typeof readWardrobeAffordance> =
    readWardrobeAffordance(reader.prop, "holdRight", "handle");
  if (!heldRight.success) return heldRight;
  const left: IAutoMovieAffordance = heldLeft.value;
  const right: IAutoMovieAffordance = heldRight.value;
  const inner: number = opening.width! / 2;
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    props.partner,
  );
  if (inner <= partner.body.measure.headRadius)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "opening",
      value: inner,
      feasible: { kind: "range", minimum: partner.body.measure.headRadius, maximum: null, unit: "m", open: "minimum" },
      reason: "the loop's inner half-breadth does not clear the wearer's head radius",
      fix: "use a wider loop",
    });
  const otherHeld: string | undefined = context.entry.holds[other];
  if (otherHeld !== undefined && otherHeld !== props.prop)
    return refuseHumanMotion(wardrobeFinding("side", other, "free the assisting hand before lifting the loop"));
  const socket: IAutoMovieVector3 = AutoMovieCoreRigidTransform.inverse(
    held.frame,
  ).position;
  const leftKept: boolean =
    AutoMovieCoreVector3.distance(left.frame.translation, socket) <
    AutoMovieCoreVector3.distance(right.frame.translation, socket);
  const hold: IAutoMovieAffordance = leftKept ? left : right;
  const brace: IAutoMovieAffordance = leftKept ? right : left;
  const entry: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const bothHeld: boolean = otherHeld === props.prop;
  const relative: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative> = AutoMovieCoreRigidTransform.prepareRelative(
    entry,
  );
  const carried: ReturnType<typeof wrist> = wrist(context, side);
  if (!carried.success)
    return { ...carried, warnings: [...(retained.warnings ?? []), ...(carried.warnings ?? [])] };
  const carrying: IAutoMovieRigidTransform = relative(carried.value);
  const assisted: ReturnType<typeof prepareGripAt> | undefined = bothHeld
    ? undefined
    : prepareGripAt(
        {
          ...context,
          prop: (): IAutoMovieMotionHumanPropReader => ({
            prop: reader.prop,
            frame: () => IDENTITY,
          }),
        },
        {
          side: other,
          target: { type: "site", entity: props.prop, site: brace.id },
        },
      );
  if (assisted?.success === false)
    return { ...assisted, warnings: [...(retained.warnings ?? []), ...(carried.warnings ?? []), ...(assisted.warnings ?? [])] };
  const sampled: IAutoMovieResult<IAutoMovieMotionHumanGrip.IHeld, IAutoMovieMotionError, null> | undefined =
    assisted === undefined ? undefined : assisted.value(0);
  const bracing: ReturnType<typeof wrist> | undefined = bothHeld
    ? wrist(context, other)
    : undefined;
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(retained.warnings ?? []),
    ...(carried.warnings ?? []),
    ...(bracing?.warnings ?? []),
    ...(assisted?.warnings ?? []),
    ...(sampled?.warnings ?? []),
  ];
  if (bracing?.success === false) return { ...bracing, warnings };
  if (sampled?.success === false) return { ...sampled, warnings };
  const assisting: IAutoMovieMotionHumanGrip.IHeld | undefined = sampled?.value;
  const support: IAutoMovieRigidTransform = assisting === undefined
    ? relative(bracing!.value)
    : { position: assisting.goal.point, rotation: assisting.goal.rotation! };
  const dresser: ReturnType<typeof readOverheadDresser> = readOverheadDresser(
    context.body,
    context.entry.pose,
    side,
    bothHeld,
  );
  const recipient: ReturnType<typeof readOverheadRecipient> =
    readOverheadRecipient(partner, context.offset);
  const handGap: IOverheadHandGap = placeOverHeadHandGap({
    body: context.body,
    shapes,
    wear,
    posture: context.entry.posture,
    dresser,
    side,
    other,
    holding: target(carrying),
    grasping: target(support),
    ...(assisting === undefined
      ? {}
      : { assistingFingers: assisting.closure.joints }),
    partner: recipient,
  });
  const clearance: number = AutoMovieCoreVector3.distance(
    humanHandPrepareOffset(context.body, side, "grip")().point,
    humanHandPrepareOffset(context.body, side, "palm")().point,
  ) + AutoMovieCoreFilmTolerance.SELF;
  const actor: IOverheadSweep = prepareHumanOverHeadClearance(
    shapes,
    prepareHumanColliderPlacementPlace(dresser.receiving)(dresser.pose),
  );
  const sweeps: IOverheadHandGapSweeps = handGap.sweeps!;
  const phases: Record<Parameters<AdmitOverheadSpan>[0], IOverheadSweep> = {
    lift: bothHeld ? sweeps.assisted : sweeps.approaching,
    lower: sweeps.assisted,
    assistedSeat: sweeps.seating,
    carriedSeat: sweeps.carried,
  };
  const admit: AdmitOverheadSpan = (phase, from, to, onRefusal): boolean => {
    function clears(
      surface: string,
      sweep: IOverheadSweep,
      minimum: number,
    ): boolean {
      return clearsOverheadOriginSpan(
        from,
        to,
        sweep,
        minimum,
        (ratio: number, gap: number): void =>
          onRefusal?.(surface, ratio, gap, minimum),
      );
    }
    return clears("wearer's body against the loop and carrying hands", phases[phase], AutoMovieCoreFilmTolerance.SELF) &&
      clears("dresser's body against the loop", actor, -AutoMovieCoreFilmTolerance.RIGID);
  };
  const placement: ReturnType<typeof prepareOverheadPath> = prepareOverheadPath(
    {
      wear,
      front,
      centre,
      halfBreadth: inner,
      body: recipient.body,
      bones: recipient.bones,
      clearance,
    },
  );
  if (!placement.success)
    return { ...placement, warnings: [...warnings, ...(placement.warnings ?? [])] };
  const stopped: IAutoMovieResult<T, IAutoMovieMotionError, null> =
    placement.value.stops(entry, handGap, admit, (path: IOverheadStops) =>
      fit({
        path,
        lowering: path.lengths.slice(1).reduce(
          (sum: number, distance: number): number => sum + distance,
          0,
        ),
        side,
        other,
        hold,
        brace,
        bothHeld,
        seat: partner.body.surfaces.regions.sternum.bone,
      }),
    );
  const findings: readonly IAutoMovieMotionError[] = [
    ...warnings,
    ...(placement.warnings ?? []),
    ...(stopped.warnings ?? []),
  ];
  return findings.length === 0 ? stopped : { ...stopped, warnings: findings };
}

export { course as prepareHumanNeckLoopCourse };
