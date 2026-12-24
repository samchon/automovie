import type { IAutoMovieHumanHairDesign } from "@automovie/interface";

import { HUMAN_HANGING_HAIR } from "./HUMAN_HANGING_HAIR";
import { HUMAN_STANDING_HAIR } from "./HUMAN_STANDING_HAIR";
import { designHumanHair } from "./designHumanHair";

/**
 * Designs behind the three named cuts.
 *
 * A crop has one for each way its length lies: it stands, lies as combed or falls
 * from a part. All its hair is of one length.
 */
export const HUMAN_NAMED_HAIR = {
  bob: HUMAN_HANGING_HAIR.middlePartBob.style,
  fallingCrop: HUMAN_HANGING_HAIR.longStraight.style,
  lyingCrop: HUMAN_STANDING_HAIR.crop.style,
  standingCrop: designHumanHair({
    loose: 0.02,
    common: { rise: 65, hold: 0.8, width: 6, gather: 0.25, stagger: 0.05 },
    locks: [
      ["front", [0, 40], [[4, 22, 20]], { side: "one" }],
      ["top", [10, 72], [[8, 45, 20]], { side: "one" }],
      ["top side", [60, 55], [[54, 30, 20]]],
      ["side", [90, 20], [[96, -12, 16]], { rise: 50 }],
      ["crown", [180, 58], [[180, 20, 20]], { side: "one" }],
      ["back", [150, 10], [[158, -25, 16]], { rise: 50 }],
      ["nape", [165, -28], [[170, -48, 10]], { rise: 35 }],
    ],
  }),
  // The contract gives 0.77 of the length to the sides and 0.52 to the back.
  short: designHumanHair({
    parts: {
      side: [[-24, 30], [-38, 58], [-115, 72]],
    },
    locks: [
      ["sweep", [0, 38], [[50, 45, 16], [85, 22, 9], [105, 5, 4]], { side: "one", rise: 50 }],
      ["sweep back", [-60, 80], [[80, 62, 13], [115, 28, 7], [125, 8, 4]], { side: "one", rise: 40 }],
      ["far side", [80, 40], [[100, 18, 5], [115, 0, 3]], { side: "one", length: 0.77, rise: 25 }],
      ["part side", [-55, 42], [[-85, 25, 4], [-105, 5, 3]], { side: "one", length: 0.77, rise: 25 }],
      ["sideburn", [90, 8], [[102, -8, 3]], { length: 0.52, rise: 20, width: 8 }],
      ["crown", [180, 60], [[180, 20, 6], [180, -10, 3]], { side: "one", rise: 25 }],
      ["back", [180, 20], [[180, -10, 4]], { side: "one", length: 0.52, rise: 22 }],
      ["nape", [155, -8], [[165, -40, 3]], { length: 0.52, rise: 20, width: 9 }],
    ],
  }),
} as const satisfies Readonly<Record<string, IAutoMovieHumanHairDesign>>;
