import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHandToFaceArm,
  IAutoMovieMotionHumanHandToFaceRows,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { composeMotionHumanAction } from "../../internal/phase-clock/composeMotionHumanAction";
import { humanJointsPulse } from "../../internal/authored-joint-motion/humanJointsPulse";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanHeadShare } from "../../internal/partner-contact/prepareHumanHeadShare";
import { touchPrimitive } from "../../internal/touch-placement/touchPrimitive";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { handToFaceDrinkable } from "../../internal/face-gestures/handToFaceDrinkable";
import { handToFacePhone } from "../../internal/face-gestures/handToFacePhone";
import { handToFaceRows } from "../../daily/internal/handToFaceRows";
import { prepareHandToFaceArm } from "../../internal/touch-placement/prepareHandToFaceArm";
import { prepareHandToFaceHeldPhone } from "../../internal/collider-placement/prepareHandToFaceHeldPhone";
import { prepareHandToFaceRegion } from "../../daily/internal/prepareHandToFaceRegion";
import { prepareHandToFaceVessel } from "../../daily/internal/prepareHandToFaceVessel";
import { keepHumanHeldContact } from "../../internal/held-prop/keepHumanHeldContact";
import { prepareHeldPropEffector } from "../../internal/held-prop/prepareHeldPropEffector";
import { readHumanHeldContactSides } from "../../internal/held-prop/readHumanHeldContactSides";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanBend } from "../AutoMovieMotionHumanBend";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";

/**
 * Prepare one face reach using the daily hand-to-face placement and arm fit.
 *
 * The caller's clock replaces the task clock. The head drives the target
 * before the arm is fitted. The head's influence ramps in and out as in Godot
 * LookAtModifier3D (scene/3d/look_at_modifier_3d.cpp at
 * 7c97c297793ce4711679491d34693a5719a79ebe).
 */
export function prepareHumanReachFace<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IFace<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, start, end, side, region, contact, prop } = props;
  const { body } = context;
  const ready: number = phases.time(start);
  const relax: number = end === undefined ? phases.end : phases.time(end);
  const bone: AutoMovieHumanoidBone = body.surfaces.regions[region].bone;
  const drink: boolean = contact === "drink";
  const phone: boolean = contact === "phone";
  const wipe: boolean = contact === "wipe";
  const sameEar: boolean = region === (side === "left" ? "earLeft" : "earRight");
  if (
    (bone !== "head" &&
      bone !== "jaw" &&
      bone !== "leftEye" &&
      bone !== "rightEye") ||
    (drink && region !== "mouth") ||
    (phone && region !== "earLeft" && region !== "earRight")
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "region",
      value: region,
      reason: `${context.subject}'s ${contact} cannot use the ${region} region`,
      fix: drink
        ? "use the mouth"
        : phone
          ? "use an ear"
          : "use a region on the head",
    });
  if (ready > relax || (wipe && ready === relax))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: relax,
      feasible: { kind: "range", minimum: ready, maximum: phases.end, unit: "s" },
      reason: wipe
        ? "a wipe needs time between arrival and release"
        : "the hand cannot leave the face before it arrives",
      fix: wipe
        ? "leave a positive contact interval"
        : "order the contact instants",
    });

  const row: IAutoMovieMotionHumanHandToFaceRows.IRow = {
    ...ROWS[contact],
    region,
  };
  const clock: IAutoMovieMotionClock = faceClock(phases.end, ready, relax);
  const layered: boolean = (context.beneath?.length ?? 0) > 0;
  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    (layered ? undefined : context.carrier?.posture) ??
    prepareHumanBeneath(context);
  const entry: IAutoMovieMotionHumanPosture = beneath(0);
  const at: IAutoMovieMotionHumanPosture = ready === 0 ? entry : beneath(ready);
  const heldPhone: boolean = phone && prop !== undefined;
  const bones: IAutoMovieResolvedBones = heldPhone
    ? preparePoseBones(body, [bone])(context.entry.pose)
    : [];
  const place: ReturnType<ReturnType<typeof prepareHandToFaceRegion>> =
    prepareHandToFaceRegion(context, row, bones, heldPhone ? side : undefined)(
      side,
      region,
    );
  const head: IAutoMovieMotionHumanJoints.Angles =
    prepareHumanHeadShare(0)(drink && ready === relax ? 0 : row.head);
  const turn: IAutoMovieMotionHumanPrimitive = humanJointsPulse(
    clock,
    drink ? ["ready", "strokeEnd"] : ["start", "ready"],
    ["relax", "end"],
    head,
  );
  const atFace: IAutoMovieMotionHumanPosture =
    row.head === 0 || (drink && ready < relax) ? at : turn.write(at, ready);
  const turned: IAutoMovieMotionHumanPosture =
    drink && ready < relax ? turn.write(beneath(relax), relax) : atFace;
  const vessel: ReturnType<typeof prepareHeldVessel> | undefined =
    drink && prop !== undefined
      ? prepareHeldVessel(
          context,
          props,
          prop,
          row,
          atFace,
          turned,
          place,
          ready,
          relax,
        )
      : undefined;
  const effector: IAutoMovieMotionHumanTouchEffector.IEffector =
    vessel?.effector ??
    (prop !== undefined
      ? prepareHeldPropEffector(
          context,
          row,
          side,
          prop,
          row.point ?? facePropSite(context, props, prop),
        )()
      : phone && body.profile.earRayOrigin !== undefined
        ? handToFacePhone(body, side, row.effector)
        : row.effector);
  const arm: IAutoMovieMotionHumanHandToFaceArm.IArm = prepareHandToFaceArm({
    body,
    side,
    atFace,
    turned,
    place,
    tangent: row.tangent,
    upright: drink,
    effector,
    own: null,
    ...(vessel === undefined ? {} : { drink: vessel.drink }),
  });
  const stroke: IAutoMovieMotionHumanTouch.ITouch = {
    body,
    clock,
    side,
    rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
    effector,
    region: place,
    kind: row.kind,
    count: 1,
    tangent: row.tangent,
    bend: arm.bend,
    reference: arm.reference,
    lay: arm.lay,
    entry,
    ...(arm.facing === undefined ? {} : { facing: arm.facing }),
    ...(arm.lean === undefined ? {} : { lean: arm.lean }),
    ...(heldPhone
      ? {
          turn: {
            axis: {
              from: 0,
              to: 180,
              resolution:
                (AutoMovieEngineFilmTolerance.REFINEMENT / body.measure.hand) *
                (180 / Math.PI),
              unit: "deg",
              symmetric: true,
              periodic: true,
            },
          },
        }
      : {}),
    ...(prop !== undefined
      ? { fingers: "keep" as const }
      : row.effector.tool === undefined
        ? {
            contact: {
              kind: "person" as const,
              subject: context.subject,
              region,
            },
          }
        : {}),
  };
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: { end: phases.end, events: [], contacts: [], posture: beneath },
    clock,
    primitives: [...(row.head === 0 ? [] : [turn]), ...touchPrimitive(stroke)],
  });
  const kept: IAutoMovieMotionHumanActionPlan =
    prop === undefined ? plan : keepHumanHeldContact(context, plan, side, prop);
  const verify: IAutoMovieMotionHumanActionPlan["verifyDisplayed"] =
    heldPhone && prop !== undefined && sameEar && body.profile.earRayOrigin !== undefined
      ? prepareHandToFaceHeldPhone(context, side, prop, clock)
      : undefined;
  const channels: AutoMovieMotionHumanChannel[] = [`${side}Arm`];
  if (prop === undefined) channels.push(`${side}Hand`);
  if (row.head !== 0) channels.push("head");
  return prepareHumanPlan(
    {
      ...planHumanAction(kept, context),
      events: [{ name: start, time: ready }],
      hands: [side],
      ...(verify === undefined ? {} : { verifyDisplayed: verify }),
    },
    { name: `reach.face.${side}`, channels, start: 0, end: phases.end },
  );
}

/** Map the authored instants onto the daily touch's transport and stroke. */
function faceClock(
  end: number,
  ready: number,
  relax: number,
): IAutoMovieMotionClock {
  const clock: IAutoMovieMotionClock = motionClock(end, [
    { name: "ready", time: ready },
    { name: "strokeStart", time: ready },
    { name: "strokeEnd", time: relax },
    { name: "relax", time: relax },
  ]);
  if (relax < end) return clock;
  return {
    ...clock,
    envelope: (rise, fall): ((t: number) => number) =>
      fall[0] === "relax" && fall[1] === "end"
        ? clock.ratio(rise[0], rise[1])
        : clock.envelope(rise, fall),
  };
}

/** Reuse the material point the hand acquired this prop to present. */
function facePropSite(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanReach.IFace<string>, "region" | "side">,
  prop: string,
): string {
  const use = context.entry.uses[props.side];
  if (
    context.entry.holds[props.side] === prop &&
    use !== undefined &&
    handToFaceDrinkable(use, props.region)
  )
    return use.tip;
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "prop",
    value: prop,
    reason: `the ${props.side} hand has no grip on ${prop} for use at ${props.region}`,
    fix: "take the prop with that hand for use at the region",
  });
}

/** Admit the rim and the low-elbow drinking pose before composing the arm. */
function prepareHeldVessel(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanReach.IFace<string>, "region" | "side">,
  prop: string,
  row: IAutoMovieMotionHumanHandToFaceRows.IRow,
  atFace: IAutoMovieMotionHumanPosture,
  turned: IAutoMovieMotionHumanPosture,
  place: ReturnType<ReturnType<typeof prepareHandToFaceRegion>>,
  ready: number,
  relax: number,
): ReturnType<ReturnType<typeof prepareHandToFaceVessel>> {
  const { side } = props;
  const site: string = facePropSite(context, props, prop);
  const sides: readonly IAutoMovieMotionHumanTouchEffector.IEffector[] =
    readHumanHeldContactSides(context, row, side, prop, site);
  return prepareHandToFaceVessel(context.body, side, sides)(
    atFace,
    place(atFace, ready),
    AutoMovieMotionHumanBend.prepareHang(context.body, side)(atFace),
    { posture: turned, place: place(turned, relax) },
  );
}

/** The source tasks' effector shapes, head shares and face strokes. */
const ROWS: Readonly<
  Record<
    IAutoMovieMotionHumanReach.IFace<string>["contact"],
    IAutoMovieMotionHumanHandToFaceRows.IRow
  >
> = {
  touch: handToFaceRows.ROWS.pinchNose,
  cover: { ...handToFaceRows.ROWS.washFace, kind: "hold" },
  wipe: handToFaceRows.ROWS.wipeMouth,
  drink: handToFaceRows.ROWS.drink,
  phone: handToFaceRows.ROWS.phone,
};
