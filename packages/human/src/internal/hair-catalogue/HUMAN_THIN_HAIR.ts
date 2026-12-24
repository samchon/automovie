import type { IHumanHairLook } from "./IHumanHairLook";
import { designHumanHair } from "./designHumanHair";

/** Thin and receding hair. */
export const HUMAN_THIN_HAIR = {
  recedingShort: {
    length: 28,
    curl: "I",
    hairline: "mShaped",
    style: designHumanHair({
      common: { rise: 38 },
      locks: [
        [
          "front",
          [0, 40],
          [[4, 20, 8]],
          { side: "one", width: 9, gather: 0.3, weight: 0.7 },
        ],
        [
          "top",
          [10, 72],
          [[6, 45, 8]],
          { side: "one", width: 9, gather: 0.3, weight: 0.7 },
        ],
        [
          "top side",
          [60, 55],
          [[52, 30, 8]],
          { width: 9, gather: 0.3, weight: 0.7 },
        ],
        [
          "side",
          [90, 20],
          [[96, -12, 8]],
          { width: 9, gather: 0.3, weight: 0.7 },
        ],
        [
          "sideburn",
          [80, -6],
          [[84, -18, 4]],
          { length: 0.35, width: 9, gather: 0.3, weight: 0.7 },
        ],
        [
          "crown",
          [180, 58],
          [[180, 20, 8]],
          { side: "one", width: 9, gather: 0.3, weight: 0.7 },
        ],
        [
          "back",
          [150, 10],
          [[158, -25, 8]],
          { width: 9, gather: 0.3, weight: 0.7 },
        ],
        [
          "nape",
          [165, -28],
          [[170, -48, 4.8]],
          { width: 9, gather: 0.3, weight: 0.7 },
        ],
        ["bare temple", [34, 40], [[36, 24, 8]], { weight: 0 }],
        ["bare corner", [44, 32], [[46, 18, 8]], { weight: 0 }],
      ],
    }),
  },
  horseshoe: {
    length: 22,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      common: { rise: 25, width: 8, gather: 0.2 },
      locks: [
        ["bald front", [0, 40], [[0, 20, 5]], { side: "one", weight: 0 }],
        ["bald side front", [45, 45], [[50, 25, 5]], { weight: 0 }],
        ["bald corner", [26, 33], [[28, 18, 5]], { weight: 0 }],
        ["bald temple", [52, 28], [[56, 12, 5]], { weight: 0 }],
        ["bald top", [0, 80], [[0, 50, 5]], { side: "one", weight: 0 }],
        ["bald top side", [95, 58], [[95, 30, 5]], { weight: 0 }],
        ["bald crown", [180, 52], [[180, 25, 5]], { side: "one", weight: 0 }],
        ["side", [92, 14], [[100, -14, 5]], { weight: 0.9 }],
        ["side front", [72, 20], [[82, 0, 5]], { weight: 0.9 }],
        ["back", [160, 12], [[165, -20, 5]], { weight: 0.9 }],
        ["nape", [160, -28], [[166, -48, 4]], { weight: 0.9 }],
      ],
    }),
  },
  combOver: {
    length: 130,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      loose: 0.01,
      locks: [
        [
          "over front",
          [-62, 34],
          [
            [-20, 58, 2.5],
            [40, 54, 2.5],
            [80, 26, 2.5],
          ],
          { side: "one", rise: 12, width: 7, gather: 0.8, weight: 0.15 },
        ],
        [
          "over top",
          [-80, 52],
          [
            [-60, 86, 2.5],
            [80, 66, 2.5],
            [92, 34, 2.5],
          ],
          { side: "one", rise: 12, width: 7, gather: 0.8, weight: 0.15 },
        ],
        [
          "over crown",
          [-125, 45],
          [
            [180, 68, 2.5],
            [115, 48, 2.5],
          ],
          { side: "one", rise: 12, width: 7, gather: 0.8, weight: 0.15 },
        ],
        [
          "side",
          [92, 12],
          [[100, -14, 5]],
          { length: 0.25, rise: 22, width: 8 },
        ],
        [
          "back",
          [165, 12],
          [[170, -20, 5]],
          { length: 0.25, rise: 22, width: 8 },
        ],
        [
          "nape",
          [160, -28],
          [[166, -48, 4]],
          { length: 0.25, rise: 22, width: 8 },
        ],
      ],
    }),
  },
  setCurls: {
    length: 200,
    curl: "IV",
    hairline: "round",
    style: designHumanHair({
      loose: 0.02,
      common: { rise: 50, hold: 0.2, width: 18, gather: 0.85, stagger: 0.05 },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 20],
            [76, 16, 20],
            [82, -14, 20],
          ],
          { length: 0.9 },
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 20],
            [80, 8, 20],
            [84, -14, 20],
          ],
          { length: 0.9 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 21],
            [94, 8, 21],
          ],
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 12],
            [92, -10, 14],
          ],
          { length: 0.8 },
        ],
        ["side", [105, 25], [[109, -8, 15]], { length: 0.8 }],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 22],
            [160, -5, 20],
          ],
        ],
        ["nape", [155, -15], [[158, -35, 10]], { length: 0.5 }],
      ],
    }),
  },
} satisfies Readonly<Record<string, IHumanHairLook>>;
