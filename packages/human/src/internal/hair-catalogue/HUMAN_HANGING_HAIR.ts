import type { IHumanHairLook } from "./IHumanHairLook";
import { designHumanHair } from "./designHumanHair";

/** Straight and wavy styles that hang. */
export const HUMAN_HANGING_HAIR = {
  bowlCut: {
    length: 135,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      hem: { front: 0.68, back: 0.98 },
      loose: 0.01,
      common: { turn: 20, gather: 0.2, stagger: 0 },
      locks: [
        [
          "fringe 1",
          [3, 30],
          [
            [4, 24, 13],
            [4, 4, 11],
          ],
          { length: 0.38, rise: 45, width: 10 },
        ],
        [
          "fringe edge 1",
          [30, 29],
          [
            [31, 23, 13],
            [33, 2, 11],
          ],
          { length: 0.41, rise: 45, width: 10 },
        ],
        [
          "fringe 2",
          [3, 48],
          [
            [4, 26, 13],
            [4, 4, 11],
          ],
          { length: 0.72, rise: 45, width: 10 },
        ],
        [
          "fringe edge 2",
          [26, 47],
          [
            [31, 24, 13],
            [33, 2, 11],
          ],
          { length: 0.778, rise: 45, width: 10 },
        ],
        [
          "fringe 3",
          [3, 66],
          [
            [4, 26, 13],
            [4, 4, 11],
          ],
          { length: 1.06, rise: 45, width: 10 },
        ],
        [
          "fringe edge 3",
          [20, 65],
          [
            [31, 24, 13],
            [33, 2, 11],
          ],
          { length: 1.145, rise: 45, width: 10 },
        ],
        [
          "top",
          [30, 78],
          [
            [55, 48, 15],
            [66, 18, 13],
          ],
          { rise: 40 },
        ],
        [
          "temple",
          [55, 38],
          [
            [66, 14, 11],
            [70, -5, 9],
          ],
          { length: 0.7, rise: 35 },
        ],
        ["side", [98, 28], [[100, 0, 11]], { length: 0.75 }],
        [
          "crown",
          [175, 72],
          [
            [165, 35, 16],
            [160, 0, 13],
          ],
          { rise: 40 },
        ],
        ["nape", [160, -8], [[163, -30, 6]], { length: 0.4, rise: 25 }],
      ],
    }),
  },
  curtains: {
    length: 150,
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
      locks: [
        [
          "front",
          [5, 38],
          [
            [24, 48, 20],
            [44, 30, 17],
            [56, 6, 12],
          ],
          { rise: 62, turn: 15 },
        ],
        [
          "top",
          [40, 78],
          [
            [70, 50, 15],
            [84, 18, 11],
          ],
          { rise: 45 },
        ],
        [
          "temple",
          [60, 26],
          [
            [82, 10, 7],
            [100, -2, 6],
          ],
          { length: 0.6, rise: 28 },
        ],
        ["side", [98, 18], [[106, -5, 6]], { length: 0.45, rise: 25 }],
        [
          "crown",
          [178, 70],
          [
            [172, 35, 12],
            [170, 5, 8],
          ],
          { length: 0.85, rise: 35 },
        ],
        ["nape", [160, -12], [[166, -40, 4]], { length: 0.3, rise: 20 }],
      ],
    }),
  },
  middlePartBob: {
    length: 215,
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
      hem: { front: 1, back: 0.97 },
      common: { length: 1.6, turn: 25, gather: 0.35, stagger: 0 },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 8],
            [76, 16, 9],
            [82, -14, 9],
          ],
          { rise: 28 },
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 8],
            [80, 8, 9],
            [84, -14, 9],
          ],
          { rise: 26 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 8],
            [94, 8, 9],
          ],
          { rise: 24 },
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 6],
            [92, -10, 7],
          ],
          { rise: 22 },
        ],
        ["side", [105, 25], [[109, -8, 7.5]], { rise: 22 }],
        [
          "back crown",
          [135, 58],
          [
            [142, 26, 7.5],
            [148, -8, 8],
          ],
          { rise: 22 },
        ],
        [
          "crown",
          [178, 72],
          [
            [170, 52, 7],
            [165, 22, 8],
            [160, -10, 8],
          ],
          { rise: 20 },
        ],
        ["nape", [155, -15], [[158, -35, 5]], { rise: 20 }],
      ],
    }),
  },
  bobWithBangs: {
    length: 215,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      parts: {
        fringe: [
          [-52, -20],
          [-46, 24],
          [-46, 46],
          [-30, 66],
          [0, 72],
          [30, 66],
          [46, 46],
          [46, 24],
          [52, -20],
        ],
        crown: [
          [0, 40],
          [0, 70],
          [180, 80],
        ],
      },
      hem: { front: 1, back: 0.97 },
      locks: [
        [
          "fringe 1",
          [3, 30],
          [
            [4, 24, 10],
            [4, 4, 8],
          ],
          { length: 0.19, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 1",
          [30, 29],
          [
            [31, 23, 10],
            [33, 2, 8],
          ],
          { length: 0.185, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe corner",
          [43, 20],
          [
            [43, 15, 7],
            [42, 2, 7],
          ],
          { length: 0.142, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe 2",
          [3, 48],
          [
            [4, 26, 10],
            [4, 4, 8],
          ],
          { length: 0.36, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 2",
          [26, 47],
          [
            [31, 24, 10],
            [33, 2, 8],
          ],
          { length: 0.363, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe 3",
          [3, 66],
          [
            [4, 26, 10],
            [4, 4, 8],
          ],
          { length: 0.53, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 3",
          [20, 65],
          [
            [31, 24, 10],
            [33, 2, 8],
          ],
          { length: 0.541, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "hairline",
          [58, 37],
          [
            [70, 28, 10],
            [82, 8, 10],
            [85, -14, 10],
          ],
          { length: 1.6, rise: 40, turn: 25, gather: 0.35, stagger: 0 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 11],
            [94, 8, 11],
          ],
          { length: 1.6, rise: 40, turn: 25, gather: 0.35, stagger: 0 },
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 6],
            [92, -10, 7],
          ],
          { length: 1.6, rise: 25, turn: 25, gather: 0.35, stagger: 0 },
        ],
        [
          "side",
          [105, 25],
          [[109, -8, 7.5]],
          { length: 1.6, rise: 25, turn: 25, gather: 0.35, stagger: 0 },
        ],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 12],
            [160, -5, 10],
          ],
          { length: 1.6, rise: 35, turn: 25, gather: 0.35, stagger: 0 },
        ],
        [
          "nape",
          [155, -15],
          [[158, -35, 5]],
          { length: 1.6, rise: 20, turn: 25, gather: 0.35, stagger: 0 },
        ],
      ],
    }),
  },
  lob: {
    length: 250,
    curl: "II",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
        ],
      },
      hem: { front: 1, back: 0.96 },
      common: { length: 1.6, width: 18, gather: 0.4, stagger: 0 },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 12],
            [76, 16, 12],
            [82, -14, 12],
          ],
          { rise: 50 },
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 12],
            [80, 8, 12],
            [84, -14, 12],
          ],
          { rise: 40 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 13],
            [94, 8, 13],
          ],
          { rise: 40 },
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 7.2],
            [92, -10, 8.4],
          ],
          { rise: 25 },
        ],
        ["side", [105, 25], [[109, -8, 9]], { rise: 25 }],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 14],
            [160, -5, 12],
          ],
          { rise: 35 },
        ],
        ["nape", [155, -15], [[158, -35, 6]], { rise: 20 }],
      ],
    }),
  },
  sideSweptLong: {
    length: 430,
    curl: "II",
    hairline: "round",
    style: designHumanHair({
      parts: {
        side: [
          [-24, 30],
          [-38, 58],
          [-115, 72],
        ],
      },
      locks: [
        [
          "sweep",
          [-12, 40],
          [
            [40, 50, 15],
            [72, 22, 15],
            [84, -14, 13],
          ],
          { side: "one", length: 0.9, rise: 40 },
        ],
        [
          "sweep side",
          [28, 39],
          [
            [60, 38, 16],
            [80, 10, 14],
            [86, -14, 12],
          ],
          { side: "one", length: 0.85, rise: 35 },
        ],
        [
          "sweep back",
          [-70, 84],
          [
            [70, 56, 12],
            [92, 14, 14],
          ],
          { side: "one", rise: 30 },
        ],
        [
          "part side",
          [-44, 36],
          [
            [-74, 22, 9],
            [-84, -12, 9],
          ],
          { side: "one", length: 0.8, rise: 35 },
        ],
        [
          "part back",
          [-95, 62],
          [
            [-98, 20, 11],
            [-100, -8, 11],
          ],
          { side: "one", length: 0.9 },
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 7.2],
            [92, -10, 8.4],
          ],
          { rise: 25 },
        ],
        ["side", [105, 25], [[109, -8, 9]], { rise: 25 }],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 14],
            [160, -5, 12],
          ],
          { rise: 35 },
        ],
        ["nape", [155, -15], [[158, -35, 6]], { rise: 20 }],
      ],
    }),
  },
  longStraight: {
    length: 620,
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
      common: { gather: 0.35, stagger: 0.04 },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 9],
            [76, 16, 9],
            [82, -14, 9],
          ],
          { rise: 50 },
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 9],
            [80, 8, 9],
            [84, -14, 9],
          ],
          { rise: 40 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 10],
            [94, 8, 10],
          ],
          { rise: 40 },
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 5.4],
            [92, -10, 6.3],
          ],
          { rise: 25 },
        ],
        ["side", [105, 25], [[109, -8, 6.75]], { rise: 25 }],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 11],
            [160, -5, 9],
          ],
          { rise: 35 },
        ],
        ["nape", [155, -15], [[158, -35, 4.5]], { rise: 20 }],
      ],
    }),
  },
  longLayers: {
    length: 560,
    curl: "II",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
        ],
      },
      common: { width: 20, gather: 0.55, stagger: 0.18 },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 13],
            [76, 16, 13],
            [82, -14, 13],
          ],
          { length: 0.72, rise: 50 },
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 13],
            [80, 8, 13],
            [84, -14, 13],
          ],
          { length: 0.8, rise: 40 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 14],
            [94, 8, 14],
          ],
          { length: 0.9, rise: 40 },
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 7.8],
            [92, -10, 9.1],
          ],
          { length: 0.7, rise: 25 },
        ],
        ["side", [105, 25], [[109, -8, 9.75]], { length: 0.9, rise: 25 }],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 15],
            [160, -5, 13],
          ],
          { rise: 35 },
        ],
        ["nape", [155, -15], [[158, -35, 6.5]], { length: 0.8, rise: 20 }],
      ],
    }),
  },
  himeCut: {
    length: 600,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      parts: {
        fringe: [
          [-52, -20],
          [-46, 24],
          [-46, 46],
          [-30, 66],
          [0, 72],
          [30, 66],
          [46, 46],
          [46, 24],
          [52, -20],
        ],
        crown: [
          [0, 40],
          [0, 70],
          [180, 80],
        ],
      },
      loose: 0.01,
      locks: [
        [
          "fringe 1",
          [3, 30],
          [
            [4, 24, 9],
            [4, 4, 7],
          ],
          { length: 0.068, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 1",
          [30, 29],
          [
            [31, 23, 9],
            [33, 2, 7],
          ],
          { length: 0.066, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe corner",
          [43, 20],
          [
            [43, 15, 7],
            [42, 2, 7],
          ],
          { length: 0.0505, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe 2",
          [3, 48],
          [
            [4, 26, 9],
            [4, 4, 7],
          ],
          { length: 0.13, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 2",
          [26, 47],
          [
            [31, 24, 9],
            [33, 2, 7],
          ],
          { length: 0.13, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe 3",
          [3, 66],
          [
            [4, 26, 9],
            [4, 4, 7],
          ],
          { length: 0.191, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 3",
          [20, 65],
          [
            [31, 24, 9],
            [33, 2, 7],
          ],
          { length: 0.194, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "sidelock",
          [57, 30],
          [
            [72, 14, 10],
            [77, -12, 10],
          ],
          { length: 0.31, gather: 0.45, stagger: 0 },
        ],
        [
          "sidelock low",
          [66, 16],
          [
            [75, 4, 9],
            [78, -14, 9],
          ],
          { length: 0.25, gather: 0.45, stagger: 0 },
        ],
        [
          "hairline",
          [66, 40],
          [
            [80, 30, 9],
            [94, 10, 9],
            [98, -14, 8],
          ],
          { rise: 40, gather: 0.3, stagger: 0.02 },
        ],
        [
          "top",
          [40, 78],
          [
            [84, 48, 10],
            [104, 8, 9],
          ],
          { rise: 40, gather: 0.3, stagger: 0.02 },
        ],
        [
          "temple",
          [84, 24],
          [
            [92, 8, 5.4],
            [96, -10, 6.3],
          ],
          { rise: 25, gather: 0.3, stagger: 0.02 },
        ],
        [
          "side",
          [105, 25],
          [[109, -8, 6.75]],
          { rise: 25, gather: 0.3, stagger: 0.02 },
        ],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 11],
            [160, -5, 9],
          ],
          { rise: 35, gather: 0.3, stagger: 0.02 },
        ],
        [
          "nape",
          [155, -15],
          [[158, -35, 4.5]],
          { rise: 20, gather: 0.3, stagger: 0.02 },
        ],
      ],
    }),
  },
  shag: {
    length: 330,
    curl: "II",
    hairline: "round",
    style: designHumanHair({
      parts: {
        fringe: [
          [-52, -20],
          [-46, 24],
          [-46, 46],
          [-30, 66],
          [0, 72],
          [30, 66],
          [46, 46],
          [46, 24],
          [52, -20],
        ],
        crown: [
          [0, 40],
          [0, 70],
          [180, 80],
        ],
      },
      loose: 0.08,
      locks: [
        [
          "fringe 1",
          [3, 30],
          [
            [4, 24, 15],
            [4, 4, 13],
          ],
          { length: 0.143, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 1",
          [30, 29],
          [
            [31, 23, 15],
            [33, 2, 13],
          ],
          { length: 0.154, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe corner",
          [43, 20],
          [
            [43, 15, 11],
            [42, 2, 11],
          ],
          { length: 0.118, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe 2",
          [3, 48],
          [
            [4, 26, 15],
            [4, 4, 13],
          ],
          { length: 0.27, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 2",
          [26, 47],
          [
            [31, 24, 15],
            [33, 2, 13],
          ],
          { length: 0.292, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe 3",
          [3, 66],
          [
            [4, 26, 15],
            [4, 4, 13],
          ],
          { length: 0.398, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "fringe edge 3",
          [20, 65],
          [
            [31, 24, 15],
            [33, 2, 13],
          ],
          { length: 0.429, rise: 45, width: 10, gather: 0.3, stagger: 0.03 },
        ],
        [
          "hairline",
          [58, 37],
          [
            [70, 28, 16],
            [82, 8, 16],
            [85, -14, 16],
          ],
          { length: 0.7, rise: 40, width: 15, gather: 0.65, stagger: 0.35 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 17],
            [94, 8, 17],
          ],
          { length: 0.6, rise: 40, width: 15, gather: 0.65, stagger: 0.35 },
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 9.6],
            [92, -10, 11.2],
          ],
          { length: 0.6, rise: 25, width: 15, gather: 0.65, stagger: 0.35 },
        ],
        [
          "side",
          [105, 25],
          [[109, -8, 12]],
          { length: 0.85, rise: 25, width: 15, gather: 0.65, stagger: 0.35 },
        ],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 18],
            [160, -5, 16],
          ],
          { length: 0.75, rise: 35, width: 15, gather: 0.65, stagger: 0.35 },
        ],
        [
          "nape",
          [155, -15],
          [[158, -35, 8]],
          { rise: 20, width: 15, gather: 0.65, stagger: 0.35 },
        ],
      ],
    }),
  },
  mullet: {
    length: 300,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      common: { gather: 0.6, stagger: 0.25 },
      locks: [
        [
          "fringe 1",
          [3, 30],
          [
            [4, 24, 12],
            [4, 4, 10],
          ],
          { length: 0.137, rise: 45, width: 10 },
        ],
        [
          "fringe edge 1",
          [30, 29],
          [
            [31, 23, 12],
            [33, 2, 10],
          ],
          { length: 0.148, rise: 45, width: 10 },
        ],
        [
          "fringe 2",
          [3, 48],
          [
            [4, 26, 12],
            [4, 4, 10],
          ],
          { length: 0.259, rise: 45, width: 10 },
        ],
        [
          "fringe edge 2",
          [26, 47],
          [
            [31, 24, 12],
            [33, 2, 10],
          ],
          { length: 0.28, rise: 45, width: 10 },
        ],
        [
          "fringe 3",
          [3, 66],
          [
            [4, 26, 12],
            [4, 4, 10],
          ],
          { length: 0.382, rise: 45, width: 10 },
        ],
        [
          "fringe edge 3",
          [20, 65],
          [
            [31, 24, 12],
            [33, 2, 10],
          ],
          { length: 0.412, rise: 45, width: 10 },
        ],
        ["top", [30, 76], [[56, 50, 15]], { length: 0.32, rise: 50 }],
        [
          "temple",
          [60, 24],
          [[70, 6, 6]],
          { length: 0.17, rise: 28, gather: 0.4, stagger: 0.12 },
        ],
        [
          "side",
          [88, 24],
          [[96, 2, 6]],
          { length: 0.22, rise: 28, gather: 0.4, stagger: 0.12 },
        ],
        [
          "over ear",
          [100, 8],
          [[108, -8, 5]],
          { length: 0.16, rise: 22, gather: 0.4, stagger: 0.12 },
        ],
        [
          "crown",
          [178, 66],
          [
            [172, 30, 12],
            [168, 0, 9],
          ],
          { length: 0.75, rise: 40 },
        ],
        ["behind ear", [116, 4], [[140, -22, 8]], { length: 0.8, rise: 22 }],
        ["back", [150, 10], [[156, -20, 8]], { length: 0.9, rise: 25 }],
        ["nape", [160, -22], [[162, -38, 6]], { length: 0.85, rise: 20 }],
      ],
    }),
  },
} satisfies Readonly<Record<string, IHumanHairLook>>;
