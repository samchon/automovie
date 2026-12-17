import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustodyWear,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSlipRing,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { readWardrobeHoldingHand } from "../wardrobe/readWardrobeHoldingHand";
import { SLIP_RING_LINE_UP } from "./SLIP_RING_LINE_UP";
import { SLIP_RING_SEAT } from "./SLIP_RING_SEAT";
import type { IFinger } from "./slip-ring/IFinger";
import type { SlipRingInstant } from "./slip-ring/SlipRingInstant";
import type { SlipRingPhase } from "./slip-ring/SlipRingPhase";
import { fingerFrame } from "./slip-ring/fingerFrame";
import { fingerOf } from "./slip-ring/fingerOf";
import { prepareSlipRingWear } from "./slip-ring/prepareSlipRingWear";
import { ringRoll } from "./slip-ring/ringRoll";
import { underside } from "./slip-ring/underside";

/**
 * Slip a ring onto a partner's finger.
 *
 * The partner presents the hand first (`presentHand`); this action reads it
 * live. The dresser's other hand takes the partner's forearm first, its palm
 * laid under the forearm halfway along it (`AutoMovieMotionHumanReach.arm` on
 * a segment of the partner's forearm), and lets go only once the ring hand is
 * back: the non-dominant hand leads and lags the dominant one (Guiard 1987, J
 * Motor Behav 19:486). The ring hand lays the ring on the finger
 * (`AutoMovieMotionHumanCustody.place`, a wear on a point of the partner's
 * proximal phalanx): its `wear` socket comes onto the phalanx a third of the
 * way from its base (`SLIP_RING_SEAT`), arriving along the finger from
 * beyond its tip (the straight last stretch runs from `SLIP_RING_LINE_UP`
 * past the fingertip to the seat), and its roll about the finger is left free
 * so the arm's fit chooses it. From `strokeEnd` the ring is worn on the
 * partner's phalanx and the grip ends, so custody passes without a gap.
 *
 * Events: `ready` and `strokeStart` as the ring lines up beyond the fingertip,
 * `strokeEnd` as it is seated and worn, `relax` as the ring hand leaves;
 * `strokeEnd` is decisive.
 *
 * Refusals: `participant` on `partner` for the performer itself, and on
 * `finger` for a finger the partner's rig lacks; the place's and the reach's
 * refusals of a ring not held and a hand beyond reach.
 */
export function slipRing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const params: IAutoMovieMotionHumanSlipRing = context.params;
  if (params.partner === context.subject)
    return refuseHumanMotion({
      kind: "participant",
      axis: "partner",
      value: params.partner,
      reason: "a ring is slipped onto another performer's finger",
      fix: "name another performer as the partner",
    }, context.offset);
  const side: AutoMovieHumanSide = params.side ?? "right";
  const steady: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const hand: AutoMovieHumanSide = params.hand ?? "left";
  const finger: IAutoMovieMotionHumanSlipRing.Finger = params.finger ?? "ring";
  const left: boolean = hand === "left";
  const { base, tip: fingertipSite }: IFinger = fingerOf(left, finger);
  if (
    context.performer(params.partner).body.bones[
      AutoMovieCoreBoneIndex[base]
    ] === undefined
  )
    return refuseHumanMotion({
      kind: "participant",
      axis: "finger",
      value: finger,
      reason: `the partner's rig has no ${base} bone to wear a ring on`,
      fix: "name a finger the partner's rig has",
    }, context.offset);
  const held = readWardrobeHoldingHand(context, {
    prop: params.prop,
    side,
    axis: "prop",
  });
  if (!held.success) return held;

  // The seat on the phalanx and the fingertip the ring threads on from.
  const seat: IAutoMovieMotionFrameTargetSegment = {
    type: "segment",
    entity: params.partner,
    link: base,
    share: SLIP_RING_SEAT,
  };
  const tip: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: params.partner,
    site: fingertipSite,
  };
  const wornAt: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: seat },
  )(0);
  if (!wornAt.success) return withContactWarnings(wornAt, held);
  const seated: IAutoMovieRigidTransform = wornAt.value;
  const tipAt: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: tip },
  )(0);
  if (!tipAt.success) return withContactWarnings(tipAt, held, wornAt);
  const fingertip: IAutoMovieVector3 = tipAt.value.position;
  const axial: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    fingertip,
    seated.position,
  );
  const setback: number =
    AutoMovieCoreVector3.length(axial) + SLIP_RING_LINE_UP;
  const aligned: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: seated.position,
      rotation: fingerFrame(axial, seated.rotation),
    },
  };
  const offset: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareRelative>> =
    AutoMovieMotionHumanFrame.prepareRelative(context, { target: aligned, in: seat })(
      0,
    );
  if (!offset.success) return withContactWarnings(offset, held, wornAt, tipAt);
  const destination: IAutoMovieMotionHumanCustodyWear = {
    type: "wear",
    on: seat,
    offset: offset.value,
  };
  // The steadying palm under the partner's forearm, halfway along it.
  const segment: IAutoMovieMotionFrameTargetSegment = {
    type: "segment",
    entity: params.partner,
    link: left ? "leftLowerArm" : "rightLowerArm",
    share: 0.5,
  };
  const segmentAt: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> = AutoMovieMotionHumanFrame.prepareAt(context, { target: segment })(
    0,
  );
  if (!segmentAt.success)
    return withContactWarnings(segmentAt, held, wornAt, tipAt, offset);
  const forearm: IAutoMovieMotionFrameTargetSegment = {
    ...segment,
    face: underside(segmentAt.value.rotation),
  };

  const roll = ringRoll(context, side);
  if (!roll.success)
    return withContactWarnings(roll, held, wornAt, tipAt, offset, segmentAt);
  const carrying: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target: seat,
    effector: { type: "held", prop: params.prop, site: "wear" },
  })(0);
  if (!carrying.success)
    return withContactWarnings(carrying, held, wornAt, tipAt, offset, segmentAt, roll);
  const ringReach: number = carrying.value.travel;
  const freedom: IAutoMovieMotionContactFreedomSlab | undefined = roll.value;
  const bracing: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> = AutoMovieMotionHumanReach.prepareMeasure(
    context,
    {
      limb: steady === "left" ? "leftArm" : "rightArm",
      side: steady,
      target: forearm,
    },
  )(0);
  if (!bracing.success)
    return withContactWarnings(bracing, held, wornAt, tipAt, offset, segmentAt, roll, carrying);
  const steadyReach: number = bracing.value.travel;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<SlipRingPhase, "ready">> =
    AutoMovieMotionHumanPhases.sequenceResult<SlipRingPhase, "ready">(context, {
      phases: [
        {
          name: "lead",
          length: { type: "transport", reach: steadyReach },
          event: false,
        },
        {
          name: "approach",
          length: { type: "transport", reach: ringReach },
          event: false,
        },
        {
          name: "strokeStart",
          length: { type: "transport", reach: setback },
        },
        {
          name: "strokeEnd",
          length: AutoMovieMotionHumanPhases.pause("beat"),
        },
        { name: "relax", length: { type: "transport", reach: ringReach } },
        {
          name: "release",
          length: { type: "transport", reach: steadyReach },
          event: false,
        },
      ],
      names: { strokeStart: "ready" },
    });
  if (!timed.success)
    return withContactWarnings(timed, held, wornAt, tipAt, offset, segmentAt, roll, carrying, bracing);
  const phases: IAutoMovieMotionHumanPhases<SlipRingInstant> = timed.value;
  const steadying: IAutoMovieMotionHumanPartReachArm<SlipRingInstant> = {
    type: "reachArm",
    get props(): IAutoMovieMotionHumanPartReachArm<SlipRingInstant>["props"] {
      return {
        side: steady,
        shape: "flat",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side: steady, surface: "palm" },
              target: forearm,
              align: "contact",
              freedom: {
                type: "slab",
                normal: (steady === "left"
                  ? context.body.surfaces.sockets.palmLeft
                  : context.body.surfaces.sockets.palmRight
                ).normal,
              },
            },
            start: "approach",
            end: "release",
          },
        ],
        start: "start",
        back: "end",
      };
    },
  };
  const place: IAutoMovieMotionHumanPartCustodyPlace<SlipRingInstant> = {
    type: "custodyPlace",
    get props(): IAutoMovieMotionHumanPartCustodyPlace<SlipRingInstant>["props"] {
      return {
        prop: params.prop,
        side,
        target: destination,
        via: "wear",
        setback,
        retreat: setback,
        ...(freedom === undefined ? {} : { freedom }),
        start: "approach",
        time: "strokeEnd",
        end: "release",
      };
    },
  };
  return withContactWarnings(
    prepareSlipRingWear(context, {
      clocks: [phases],
      operands: [steadying, place],
    }),
    held,
    wornAt,
    tipAt,
    offset,
    segmentAt,
    roll,
    carrying,
    bracing,
    timed,
  );
}
