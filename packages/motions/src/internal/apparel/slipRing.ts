import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSlipRing,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { bindBySide } from "../layered-action/bindBySide";
import { declareHeldTravel } from "../wardrobe/declareHeldTravel";
import { SLIP_RING } from "./SLIP_RING";
import { SLIP_RING_LINE_UP } from "./SLIP_RING_LINE_UP";
import { SLIP_RING_SEAT } from "./SLIP_RING_SEAT";
import type { IFinger } from "./slip-ring/IFinger";
import type { SlipRingPhase } from "./slip-ring/SlipRingPhase";
import { fingerOf } from "./slip-ring/fingerOf";

/**
 * Slide the ring from beyond the fingertip to the phalanx it is worn on, its
 * roll about the finger free, while the other palm steadies the partner's
 * forearm from below.
 *
 * The ring goes in the hand that holds it, onto the hand the partner presents:
 * the one that is not the partner's dominant hand when neither is named.
 *
 * The steadying hand leads and lags the ring hand (Guiard 1987, J Motor Behav
 * 19:486).
 */
export function slipRing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing>,
): ReturnType<typeof SLIP_RING> {
  const { prop, partner, finger = "ring" }: IAutoMovieMotionHumanSlipRing =
    context.params;
  return SLIP_RING(
    context,
    bindBySide<SlipRingPhase, "ready">(
      context.params.hand ?? { type: "dominant", limb: "hand", of: partner, other: true },
      (hand: AutoMovieHumanSide) =>
        bindBySide<SlipRingPhase, "ready">(
          context.params.side ?? { type: "holder", prop },
          (side: AutoMovieHumanSide) => {
            const { base, tip }: IFinger = fingerOf(hand === "left", finger);
            const phalanx: IAutoMovieMotionFrameTargetSegment = {
              type: "segment",
              entity: partner,
              link: base,
              share: SLIP_RING_SEAT,
            };
            const fingertip: IAutoMovieMotionFrameTarget = { type: "site", entity: partner, site: tip };
            // The ring's hole runs along its +Y, so its seat points toward the fingertip.
            const seat: IAutoMovieMotionFrameTarget = { type: "aimed", at: phalanx, toward: fingertip, roll: phalanx };
            const setback: IAutoMovieMotionFrameTargetProportional.IDistance = {
              from: fingertip,
              metres: SLIP_RING_LINE_UP,
            };
            const forearm: IAutoMovieMotionFrameTargetSegment = {
              type: "segment",
              entity: partner,
              link: `${hand}LowerArm`,
              share: 0.5,
              face: "down",
            };
            const steady: AutoMovieHumanSide = AutoMovieMotionHumanDominance.other(side);
            const carry: IAutoMovieMotionHumanPhases.Length = {
              type: "transport",
              reach: declareHeldTravel(side, prop, seat, "wear"),
            };
            const brace: IAutoMovieMotionHumanPhases.Length = {
              type: "transport",
              reach: {
                type: "effector",
                limb: `${steady}Arm`,
                side: steady,
                target: forearm,
                effector: { type: "hand", side: steady, surface: "palm" },
              },
            };
            return {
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
                        from: { type: "proportional", of: seat, y: setback },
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
                    setback,
                    retreat: setback,
                    freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 }, of: seat },
                    start: "approach",
                    time: "strokeEnd",
                    end: "release",
                  },
                },
              ],
            };
          },
        ),
    ),
  );
}
