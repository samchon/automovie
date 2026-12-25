import type { IHumanHairLook } from "./IHumanHairLook";
import { designHumanHair } from "./designHumanHair";

/** Styles bound to braids, twists and locs. */
export const HUMAN_ROPED_HAIR = {
  singleBraid: {
    length: 560,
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
          name: "braid",
          place: { bearing: 180, elevation: -16 },
          off: 12,
          radius: 10,
          tail: 14,
          rope: { strands: 3, thickness: 30, pitch: 62 },
        },
      ],
      loose: 0.015,
      common: { rise: 18, tie: "braid" },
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
  twinBraids: {
    length: 480,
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
          name: "braid",
          place: { bearing: 106, elevation: -24 },
          off: 9,
          radius: 8,
          tail: 12,
          rope: { strands: 3, thickness: 22, pitch: 48 },
        },
      ],
      loose: 0.015,
      common: { rise: 18, tie: "braid" },
      locks: [
        [
          "front",
          [4, 38],
          [
            [50, 42, 6],
            [88, 8, 5],
          ],
        ],
        [
          "top",
          [30, 78],
          [
            [92, 46, 6],
            [115, 8, 5],
          ],
        ],
        ["temple", [62, 22], [[92, 6, 4]]],
        [
          "sideburn",
          [82, -6],
          [
            [83, 8, 3],
            [102, 9, 4],
            [116, -4, 4],
          ],
        ],
        ["back top", [172, 60], [[145, 24, 5]]],
        ["back", [172, 10], [[145, -4, 5]]],
        ["nape", [168, -30], [[145, -24, 4]]],
      ],
    }),
  },
  boxBraids: {
    length: 480,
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
      loose: 0,
      common: {
        width: 22,
        stagger: 0.05,
        rope: { strands: 3, thickness: 8, pitch: 26 },
      },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 8],
            [76, 16, 8],
            [82, -14, 8],
          ],
          { rise: 50 },
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 8],
            [80, 8, 8],
            [84, -14, 8],
          ],
          { rise: 40 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 9],
            [94, 8, 9],
          ],
          { rise: 40 },
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 4.8],
            [92, -10, 5.6],
          ],
          { rise: 25 },
        ],
        ["side", [105, 25], [[109, -8, 6]], { rise: 25 }],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 10],
            [160, -5, 8],
          ],
          { rise: 35 },
        ],
        ["nape", [155, -15], [[158, -35, 4]], { rise: 20 }],
      ],
    }),
  },
  twists: {
    length: 170,
    curl: "VI",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
        ],
      },
      loose: 0,
      common: {
        rise: 60,
        width: 17,
        stagger: 0.15,
        rope: { strands: 2, thickness: 9, pitch: 17 },
      },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 14],
            [76, 16, 14],
            [82, -14, 14],
          ],
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 14],
            [80, 8, 14],
            [84, -14, 14],
          ],
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 15],
            [94, 8, 15],
          ],
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 8.4],
            [92, -10, 9.8],
          ],
        ],
        ["side", [105, 25], [[109, -8, 10.5]]],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 16],
            [160, -5, 14],
          ],
        ],
        ["nape", [155, -15], [[158, -35, 7]]],
      ],
    }),
  },
  locs: {
    length: 330,
    curl: "VI",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
        ],
      },
      loose: 0.02,
      common: {
        rise: 50,
        width: 17,
        stagger: 0.2,
        rope: { strands: 1, thickness: 9, pitch: 42 },
      },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 12],
            [76, 16, 12],
            [82, -14, 12],
          ],
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 12],
            [80, 8, 12],
            [84, -14, 12],
          ],
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 13],
            [94, 8, 13],
          ],
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 7.2],
            [92, -10, 8.4],
          ],
        ],
        ["side", [105, 25], [[109, -8, 9]]],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 14],
            [160, -5, 12],
          ],
        ],
        ["nape", [155, -15], [[158, -35, 6]]],
      ],
    }),
  },
  cornrows: {
    length: 330,
    curl: "VI",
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
      loose: 0,
      common: {
        width: 12,
        rope: { strands: 3, thickness: 9, pitch: 15 },
        row: true,
      },
      locks: [
        [
          "row 1",
          [8, 37],
          [
            [14, 66, 4],
            [162, 60, 4],
            [178, -32, 4],
          ],
        ],
        [
          "row 2",
          [25, 38],
          [
            [31, 60, 4],
            [159, 45, 4],
            [170, -31, 4],
          ],
        ],
        [
          "row 3",
          [42, 34],
          [
            [48, 50, 4],
            [156, 30, 4],
            [162, -30, 4],
          ],
        ],
        [
          "row 4",
          [60, 26],
          [
            [66, 38, 4],
            [153, 16, 4],
            [154, -29, 4],
          ],
        ],
        [
          "row 5",
          [80, 14],
          [
            [86, 22, 4],
            [150, 2, 4],
            [146, -28, 4],
          ],
        ],
      ],
    }),
  },
} satisfies Readonly<Record<string, IHumanHairLook>>;
