import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyWear,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSlipRing,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { SlipRingData } from "./SlipRingData";
import { wardrobeHands } from "./wardrobeHands";

/*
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
 * way from its base (`SlipRingData.SEAT`), arriving along the finger from
 * beyond its tip (the straight last stretch runs from `SlipRingData.LINE_UP`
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
export const slipRing: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSlipRing> =
  AutoMovieMotionHumanAuthoring.law({
    name: "slipRing",
    interrupts: {},
    plan: planSlipRing,
  });

function planSlipRing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanSlipRing = context.params;
  if (params.partner === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: params.partner,
      reason: "a ring is slipped onto another performer's finger",
      fix: "name another performer as the partner",
    });
  const side: AutoMovieHumanSide = params.side ?? "right";
  const steady: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const hand: AutoMovieHumanSide = params.hand ?? "left";
  const finger: IAutoMovieMotionHumanSlipRing.Finger = params.finger ?? "ring";
  const left: boolean = hand === "left";
  const { base, tip: fingertipSite }: IFinger = fingerOf(left, finger);
  if (
    context.performer(params.partner).body.bones[
      AutoMovieEngineBoneIndex[base]
    ] === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "finger",
      value: finger,
      reason: `the partner's rig has no ${base} bone to wear a ring on`,
      fix: "name a finger the partner's rig has",
    });

  // The seat on the phalanx and the fingertip the ring threads on from.
  const seat: IAutoMovieMotionFrameTargetSegment = {
    type: "segment",
    entity: params.partner,
    link: base,
    share: SlipRingData.SEAT,
  };
  const tip: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: params.partner,
    site: fingertipSite,
  };
  const seated: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    { target: seat, seconds: 0 },
  );
  const fingertip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: tip,
    seconds: 0,
  }).position;
  const axial: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    fingertip,
    seated.position,
  );
  const setback: number =
    AutoMovieEngineVector3.length(axial) + SlipRingData.LINE_UP;
  const aligned: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: seated.position,
      rotation: fingerFrame(axial, seated.rotation),
    },
  };
  const destination: IAutoMovieMotionHumanCustodyWear = {
    type: "wear",
    on: seat,
    offset: AutoMovieMotionHumanFrame.relative(context, {
      target: aligned,
      in: seat,
      seconds: 0,
    }),
  };
  // The steadying palm under the partner's forearm, halfway along it.
  const segment: IAutoMovieMotionFrameTargetSegment = {
    type: "segment",
    entity: params.partner,
    link: left ? "leftLowerArm" : "rightLowerArm",
    share: 0.5,
  };
  const forearm: IAutoMovieMotionFrameTargetSegment = {
    ...segment,
    face: underside(
      AutoMovieMotionHumanFrame.at(context, {
        target: segment,
        seconds: 0,
      }).rotation,
    ),
  };

  const ringReach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target: seat,
    seconds: 0,
    effector: { type: "held", prop: params.prop, site: "wear" },
  }).travel;
  const freedom: IAutoMovieMotionContactFreedomSlab | undefined = ringRoll(
    context,
    side,
  );
  const steadyReach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: steady === "left" ? "leftArm" : "rightArm",
    side: steady,
    target: forearm,
    seconds: 0,
  }).travel;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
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
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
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
      }),
      AutoMovieMotionHumanCustody.place(context, {
        phases,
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
      }),
    ],
    decisive: "strokeEnd",
  };
}

type Face = NonNullable<IAutoMovieMotionFrameTargetSegment["face"]>;

/*
 * The hole's axis in the hand's frame, for the placement owner to free its
 * roll without tilting it off the finger. The placement refuses a missing
 * hold itself.
 */
function ringRoll(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing>,
  side: AutoMovieHumanSide,
): IAutoMovieMotionContactFreedomSlab | undefined {
  const held: IAutoMovieMotionHumanCustody.ICustody | null =
    AutoMovieMotionHumanCustody.held(context, {
      prop: context.params.prop,
      time: 0,
    });
  if (held?.side !== side) return undefined;
  const wear: IAutoMovieAffordance = wardrobeHands.site(
    context.prop(context.params.prop).prop,
    "wear",
    "socket",
  );
  return {
    type: "slab",
    normal: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(
        held.offset.rotation,
        wear.frame.rotation,
      ),
      { x: 0, y: 1, z: 0 },
    ),
  };
}

/*
 * The ring's socket declares its hole along +Y. A finger bone's rest +Y
 * does not necessarily follow the finger, so read the actual seat-to-tip
 * chord. Keep the phalanx's transverse reference to give the freed roll a
 * reproducible starting frame.
 */
function fingerFrame(
  axial: IAutoMovieVector3,
  phalanx: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axial);
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    y,
    AutoMovieEngineQuaternion.rotateVector(phalanx, { x: 0, y: 1, z: 0 }),
  );
  const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    y,
    AutoMovieEngineQuaternion.rotateVector(phalanx, { x: 0, y: 0, z: 1 }),
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.length(normal) >=
      AutoMovieEngineVector3.length(lateral)
      ? normal
      : lateral,
  );
  return AutoMovieEngineMath.quaternionFromBasis(
    x,
    y,
    AutoMovieEngineVector3.cross(x, y),
  );
}

/*
 * Choose the local forearm face whose normal is closest to down. Only the
 * face id is fixed at entry, so the palm continues to follow the forearm.
 */
function underside(rotation: IAutoMovieQuaternion): Face {
  function height(axis: IAutoMovieVector3): number {
    return AutoMovieEngineQuaternion.rotateVector(rotation, axis).y;
  }
  const front: number = height({ x: 0, y: 0, z: 1 });
  const back: number = height({ x: 0, y: 0, z: -1 });
  const left: number = height({ x: 1, y: 0, z: 0 });
  const right: number = height({ x: -1, y: 0, z: 0 });
  // The first of the lowest, in this order.
  const lowest: number = Math.min(front, back, left, right);
  return lowest === back && back < front
    ? "back"
    : lowest === left && left < front
      ? "left"
      : lowest === right && right < front
        ? "right"
        : "front";
}

/*
 * A finger's proximal phalanx and its fingertip site.
 */
interface IFinger {
  base: AutoMovieHumanoidBone;
  tip: string;
}

/*
 * The finger a hand is given the ring on.
 */
function fingerOf(
  left: boolean,
  finger: IAutoMovieMotionHumanSlipRing.Finger,
): IFinger {
  switch (finger) {
    case "index":
      return left
        ? { base: "leftIndexProximal", tip: "indexTipLeft" }
        : { base: "rightIndexProximal", tip: "indexTipRight" };
    case "middle":
      return left
        ? { base: "leftMiddleProximal", tip: "middleTipLeft" }
        : { base: "rightMiddleProximal", tip: "middleTipRight" };
    case "ring":
      return left
        ? { base: "leftRingProximal", tip: "ringTipLeft" }
        : { base: "rightRingProximal", tip: "ringTipRight" };
    case "little":
      return left
        ? { base: "leftLittleProximal", tip: "littleTipLeft" }
        : { base: "rightLittleProximal", tip: "littleTipRight" };
  }
}
