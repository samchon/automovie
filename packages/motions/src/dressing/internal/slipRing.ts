import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSlipRing,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { SlipRingData } from "./SlipRingData";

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
  const Hand: "Left" | "Right" = hand === "left" ? "Left" : "Right";
  const base: AutoMovieHumanoidBone = `${hand}${SlipRingData.PHALANX_NAME[finger]}Proximal`;
  if (!context.performer(params.partner).body.bones.has(base))
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "finger",
      value: finger,
      reason: `the partner's rig has no ${base} bone to wear a ring on`,
      fix: "name a finger the partner's rig has",
    });

  // The seat on the phalanx and the fingertip the ring threads on from.
  const seat: IAutoMovieMotionFrameTarget.ISegment = {
    type: "segment",
    entity: params.partner,
    link: base,
    share: SlipRingData.SEAT,
  };
  const tip: IAutoMovieMotionFrameTarget.ISite = {
    type: "site",
    entity: params.partner,
    site: `${finger}Tip${Hand}`,
  };
  const setback: number =
    AutoMovieEngineVector3.distance(
      AutoMovieMotionHumanFrame.at(context, { target: seat, seconds: 0 })
        .position,
      AutoMovieMotionHumanFrame.at(context, { target: tip, seconds: 0 })
        .position,
    ) + SlipRingData.LINE_UP;
  // The steadying palm under the partner's forearm, halfway along it.
  const forearm: IAutoMovieMotionFrameTarget.ISegment = {
    type: "segment",
    entity: params.partner,
    link: `${hand}LowerArm`,
    share: 0.5,
    face: "front",
  };

  const ringReach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target: seat,
    seconds: 0,
    effector: { type: "held", prop: params.prop, site: "wear" },
  }).travel;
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
            },
            at: "approach",
            until: "release",
          },
        ],
        from: "start",
        back: "end",
      }),
      AutoMovieMotionHumanCustody.place(context, {
        phases,
        prop: params.prop,
        side,
        target: { type: "wear", on: seat },
        via: "wear",
        setback,
        retreat: setback,
        from: "approach",
        at: "strokeEnd",
        to: "release",
      }),
    ],
    decisive: "strokeEnd",
  };
}
