import type { IHumanHairLook } from "./IHumanHairLook";
import { designHumanHair } from "./designHumanHair";

/** Styles gathered to a tail or a bun. */
export const HUMAN_TIED_HAIR = {
  highPonytail: {
    length: 480,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      ties: [
        {
          name: "tail",
          place: { bearing: 180, elevation: 58 },
          off: 14,
          radius: 10,
          tail: 24,
        },
      ],
      loose: 0.015,
      common: { rise: 15, tie: "tail" },
      locks: [
        ["front", [0, 38], [[0, 70, 5]], { side: "one" }],
        ["front side", [28, 38], [[45, 68, 5]]],
        ["temple", [58, 26], [[85, 50, 4]]],
        ["side", [90, 10], [[120, 38, 4]]],
        ["back", [150, 5], [[165, 36, 4]]],
        ["nape", [165, -30], [[172, 10, 4]]],
      ],
    }),
  },
  lowPonytail: {
    length: 420,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
        ],
      },
      ties: [
        {
          name: "tail",
          place: { bearing: 180, elevation: -14 },
          off: 12,
          radius: 9,
          tail: 19,
        },
      ],
      loose: 0.015,
      common: { rise: 18, tie: "tail" },
      locks: [
        [
          "front",
          [4, 38],
          [
            [50, 42, 6],
            [100, 14, 5],
          ],
        ],
        [
          "top",
          [40, 78],
          [
            [105, 48, 6],
            [145, 10, 5],
          ],
        ],
        [
          "temple",
          [62, 22],
          [
            [95, 14, 4],
            [130, -4, 4],
          ],
        ],
        [
          "sideburn",
          [82, -6],
          [
            [83, 8, 3],
            [100, 10, 4],
            [128, -3, 4],
          ],
        ],
        ["side", [100, 15], [[130, 0, 4]]],
        ["crown", [178, 72], [[180, 30, 6]]],
        ["nape", [160, -30], [[170, -24, 3]]],
      ],
    }),
  },
  halfUp: {
    length: 480,
    curl: "II",
    hairline: "round",
    style: designHumanHair({
      ties: [
        {
          name: "tail",
          place: { bearing: 180, elevation: 42 },
          off: 10,
          radius: 7,
          tail: 15,
        },
      ],
      locks: [
        ["front", [0, 38], [[0, 70, 6]], { side: "one", rise: 15, tie: "tail" }],
        [
          "front side",
          [28, 38],
          [
            [45, 66, 6],
            [130, 66, 6],
          ],
          { rise: 15, tie: "tail" },
        ],
        [
          "temple",
          [58, 32],
          [
            [90, 42, 5],
            [140, 42, 5],
          ],
          { rise: 18, tie: "tail" },
        ],
        [
          "crown",
          [180, 66],
          [[180, 55, 6]],
          { side: "one", rise: 18, tie: "tail" },
        ],
        [
          "temple low",
          [70, 20],
          [
            [95, 34, 5],
            [140, 40, 5],
          ],
          { rise: 18, tie: "tail" },
        ],
        ["side front", [84, 4], [[90, -12, 8]], { length: 0.65, rise: 25 }],
        ["side", [98, 22], [[102, -10, 10]], { rise: 25 }],
        ["back", [150, 34], [[154, -5, 11]], { rise: 25 }],
        ["back low", [150, 0], [[154, -20, 9]], { rise: 25 }],
        ["nape", [160, -20], [[162, -38, 7]], { rise: 20 }],
      ],
    }),
  },
  pigtails: {
    length: 360,
    curl: "II",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
          [180, 30],
          [180, -65],
        ],
      },
      ties: [
        {
          name: "tail",
          place: { bearing: 112, elevation: 18 },
          off: 16,
          radius: 8,
          tail: 18,
        },
      ],
      common: { rise: 18, tie: "tail" },
      locks: [
        ["front", [4, 38], [[50, 44, 6]]],
        ["top", [30, 78], [[90, 55, 6]]],
        ["temple", [62, 22], [[85, 18, 4]]],
        [
          "sideburn",
          [82, -6],
          [
            [83, 8, 3],
            [98, 14, 4],
          ],
        ],
        ["back top", [172, 60], [[135, 40, 5]]],
        ["back", [172, 10], [[140, 14, 5]]],
        ["nape", [168, -30], [[140, -8, 4]]],
      ],
    }),
  },
  lowBun: {
    length: 420,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
        ],
      },
      ties: [
        {
          name: "bun",
          place: { bearing: 180, elevation: -8 },
          off: 2,
          radius: 9,
          tail: 11,
          bun: 22,
        },
      ],
      loose: 0.01,
      common: { rise: 18, tie: "bun" },
      locks: [
        [
          "front",
          [4, 38],
          [
            [50, 42, 6],
            [100, 14, 5],
          ],
        ],
        [
          "top",
          [40, 78],
          [
            [105, 48, 6],
            [145, 10, 5],
          ],
        ],
        [
          "temple",
          [62, 22],
          [
            [95, 14, 4],
            [130, -4, 4],
          ],
        ],
        [
          "sideburn",
          [82, -6],
          [
            [83, 8, 3],
            [100, 10, 4],
            [128, -3, 4],
          ],
        ],
        ["side", [100, 15], [[130, 0, 4]]],
        ["crown", [178, 72], [[180, 30, 6]]],
        ["nape", [160, -30], [[170, -24, 3]]],
      ],
    }),
  },
  manBun: {
    length: 300,
    curl: "II",
    hairline: "round",
    style: designHumanHair({
      ties: [
        {
          name: "bun",
          place: { bearing: 180, elevation: 48 },
          off: 5,
          radius: 8,
          tail: 10,
          bun: 17,
        },
      ],
      loose: 0.04,
      common: { rise: 15, tie: "bun" },
      locks: [
        ["front", [0, 38], [[0, 70, 5]], { side: "one" }],
        ["front side", [28, 38], [[45, 68, 5]]],
        ["temple", [58, 26], [[85, 50, 4]]],
        ["side", [90, 10], [[120, 38, 4]]],
        ["back", [150, 5], [[165, 36, 4]]],
        ["nape", [165, -30], [[172, 10, 4]]],
      ],
    }),
  },
  topKnot: {
    length: 320,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      ties: [
        {
          name: "bun",
          place: { bearing: 180, elevation: 80 },
          off: 6,
          radius: 8,
          tail: 10,
          bun: 19,
        },
      ],
      loose: 0.02,
      common: { rise: 15, tie: "bun" },
      locks: [
        ["front", [0, 38], [], { side: "one" }],
        ["front side", [28, 38], []],
        ["temple", [58, 26], []],
        ["side", [90, 10], []],
        ["back", [150, 5], []],
        ["nape", [165, -30], []],
      ],
    }),
  },
  spaceBuns: {
    length: 330,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
          [180, 30],
          [180, -65],
        ],
      },
      ties: [
        {
          name: "bun",
          place: { bearing: 76, elevation: 56 },
          off: 5,
          radius: 8,
          tail: 10,
          bun: 18,
        },
      ],
      loose: 0.015,
      common: { rise: 18, tie: "bun" },
      locks: [
        ["front", [4, 38], [[36, 52, 5]]],
        ["top", [30, 80], [[60, 68, 5]]],
        ["temple", [62, 22], []],
        ["side front", [82, 14], []],
        ["side", [104, 8], []],
        ["back top", [172, 60], [[130, 62, 5]]],
        ["back", [172, 10], [[140, 36, 4]]],
        ["nape", [168, -30], [[145, 8, 4]]],
      ],
    }),
  },
} satisfies Readonly<Record<string, IHumanHairLook>>;
