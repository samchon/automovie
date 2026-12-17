import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPartFreeHand,
} from "@automovie/interface";

import type { ContactResponsePhase } from "../ContactResponsePhase";

/**
 * Bring a free fist before the face on its own side, the palm toward the skin: a
 * forearm's radius and half a hand off it.
 */
export function declareFlinchCover(
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartFreeHand<ContactResponsePhase | "start" | "end"> {
  return {
    type: "freeHand",
    side,
    operation: {
      type: "reachArm",
      props: {
        side,
        shape: "fist",
        start: "start",
        stages: [
          {
            type: "goal",
            start: "stroke",
            end: "relax",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: {
                type: "proportional",
                of: { type: "site", site: "face" },
                x: { shares: { hand: side === "left" ? 0.5 : -0.5 } },
                y: { shares: { forearmRadius: 1, hand: 0.5 } },
                facing: { z: { x: 0, y: 0, z: -1 }, y: { x: 0, y: 1, z: 0 } },
              },
              align: "contact",
              freedom: {
                type: "slab",
                normal: { x: 0, y: 1, z: 0 },
                of: { type: "site", site: "face" },
                turn: { from: -60, to: 60 },
              },
              track: "live",
            },
          },
        ],
        back: "end",
      },
    },
  };
}
