import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanPhasesAimed,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCarrier } from "../../templates/carrier/AutoMovieMotionHumanCarrier";
import { CARRIER_WALK } from "./CARRIER_WALK";
import { handleGrip } from "./handleGrip";

/** Walk to where both handles are in reach and close the hands on them. */
export function approachCarrier(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrier.IApproachCart>,
): ReturnType<typeof CARRIER_WALK> {
  const {
    cart,
    left = "leftHandle",
    right = "rightHandle",
  }: AutoMovieMotionHumanCarrier.IApproachCart = context.params;
  const walk: IAutoMovieMotionHumanPartTravel = {
    type: "travel",
    props: {
      target: {
        type: "station",
        entity: cart,
        site: left,
        other: right,
        posture: "stand",
      },
      start: "start",
      end: "reachHandles",
    },
  };
  function reach(
    side: AutoMovieHumanSide,
    site: string,
  ): IAutoMovieMotionHumanPhasesAimed {
    const target: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: cart,
      site,
    };
    return {
      type: "aimed",
      reach: {
        type: "effector",
        limb: side === "left" ? "leftArm" : "rightArm",
        side,
        target,
        effector: { type: "hand", side, surface: "grip" },
      },
      target: { type: "grip", target, side },
    };
  }
  return CARRIER_WALK(context, {
    timing: {
      phases: [
        {
          name: "walk",
          length: { type: "operation", operation: walk },
          fixed: true,
          event: false,
        },
        {
          name: "reachHandles",
          length: {
            type: "longest",
            of: [reach("left", left), reach("right", right)],
          },
        },
        {
          name: "handlesOn",
          length: { type: "default", key: "grip.load" },
          still: true,
        },
      ],
    },
    operands: [walk],
    groups: [
      [
        handleGrip(cart, left, "left", {
          start: "reachHandles",
          time: "handlesOn",
        }),
        handleGrip(cart, right, "right", {
          start: "reachHandles",
          time: "handlesOn",
        }),
      ],
    ],
    decisive: "handlesOn",
  });
}
