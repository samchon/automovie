import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSlipRing,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { declareHeldTravel } from "../wardrobe/declareHeldTravel";
import { SLIP_RING } from "./SLIP_RING";
import { SLIP_RING_LINE_UP } from "./SLIP_RING_LINE_UP";
import { SLIP_RING_SEAT } from "./SLIP_RING_SEAT";
import type { IFinger } from "./slip-ring/IFinger";
import { fingerOf } from "./slip-ring/fingerOf";

/**
 * Slide the ring from beyond the fingertip to the phalanx it is worn on, its
 * roll about the finger free, while the other palm steadies the partner's
 * forearm from below.
 *
 * The steadying hand leads and lags the ring hand (Guiard 1987, J Motor Behav
 * 19:486).
 */
export function slipRing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing>,
): ReturnType<typeof SLIP_RING> {
  const {
    prop,
    partner,
    side = "right",
    hand = "left",
    finger = "ring",
  }: IAutoMovieMotionHumanSlipRing = context.params;
  const steady: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const { base, tip: fingertip }: IFinger = fingerOf(hand === "left", finger);
  const phalanx: IAutoMovieMotionFrameTargetSegment = {
    type: "segment",
    entity: partner,
    link: base,
    share: SLIP_RING_SEAT,
  };
  const tip: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: partner,
    site: fingertip,
  };
  // The ring's hole runs along its +Y, so its seat points toward the fingertip.
  const seat: IAutoMovieMotionFrameTarget = {
    type: "aimed",
    at: phalanx,
    toward: tip,
    roll: phalanx,
  };
  const lineUp: IAutoMovieMotionFrameTargetProportional.IDistance = {
    from: tip,
    metres: SLIP_RING_LINE_UP,
  };
  const forearm: IAutoMovieMotionFrameTargetSegment = {
    type: "segment",
    entity: partner,
    link: hand === "left" ? "leftLowerArm" : "rightLowerArm",
    share: 0.5,
    face: "down",
  };
  const carry: IAutoMovieMotionHumanPhases.Length = {
    type: "transport",
    reach: declareHeldTravel(side, prop, seat, "wear"),
  };
  const brace: IAutoMovieMotionHumanPhases.Length = {
    type: "transport",
    reach: {
      type: "effector",
      limb: steady === "left" ? "leftArm" : "rightArm",
      side: steady,
      target: forearm,
      effector: { type: "hand", side: steady, surface: "palm" },
    },
  };
  return SLIP_RING(context, {
    timing: {
      phases: [
        { name: "lead", length: brace, event: false },
        { name: "approach", length: carry, event: false },
        {
          name: "strokeStart",
          length: {
            type: "transport",
            reach: {
              type: "frames",
              from: { type: "proportional", of: seat, y: lineUp },
              to: seat,
            },
          },
        },
        { name: "strokeEnd", length: AutoMovieMotionHumanPhases.pause("beat") },
        { name: "relax", length: carry },
        { name: "release", length: brace, event: false },
      ],
      names: { strokeStart: "ready" },
    },
    operands: [
      {
        type: "reachArm",
        props: {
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
                  normal: { x: 0, y: 1, z: 0 },
                  of: forearm,
                },
              },
              start: "approach",
              end: "release",
            },
          ],
          start: "start",
          back: "end",
        },
      },
      {
        type: "custodyPlace",
        props: {
          prop,
          side,
          target: { type: "wear", on: phalanx, seat },
          via: "wear",
          setback: lineUp,
          retreat: lineUp,
          freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 }, of: seat },
          start: "approach",
          time: "strokeEnd",
          end: "release",
        },
      },
    ],
  });
}
