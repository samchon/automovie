import type { IHandPhrase } from "./IHandPhrase";
import { joinedHands } from "./joinedHands";

/**
 * Where the hands rest in a bow: `sides` on the outer thighs, `claspedFront` one on the
 * other below the waist, `overHeart` one on the chest, `palmsTogether` joined before the
 * chest. The numbers are authored choices.
 */
export const BOW_HANDS = {
  sides: [
    {
      side: "left",
      fingers: "saluteFlat",
      touch: true,
      at: { type: "site", site: "thighOuterLeft" },
    },
    {
      side: "right",
      fingers: "saluteFlat",
      touch: true,
      at: { type: "site", site: "thighOuterRight" },
    },
  ],
  claspedFront: [
    {
      side: "left",
      fingers: "saluteFlat",
      at: {
        from: { region: "abdomen" },
        out: 0.1,
        up: -0.45,
        ahead: 0.25,
        fingers: { x: -0.8, y: -0.6, z: 0 },
        palm: { x: 0, y: 0, z: -1 },
      },
    },
    {
      side: "right",
      fingers: "saluteFlat",
      touch: true,
      at: { type: "site", site: "handBackLeft" },
    },
  ],
  overHeart: [
    {
      side: "right",
      fingers: "saluteFlat",
      touch: true,
      at: { type: "site", site: "chestLeft" },
    },
  ],
  palmsTogether: joinedHands(joinedHands.PLACES.sternum),
} as const satisfies Record<string, readonly IHandPhrase.IHand[]>;
