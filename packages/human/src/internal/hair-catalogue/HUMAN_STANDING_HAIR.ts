import type { IHumanHairLook } from "./IHumanHairLook";
import { designHumanHair } from "./designHumanHair";

/** Short styles that stand or are combed over the head. */
export const HUMAN_STANDING_HAIR = {
  buzz: {
    length: 9,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      loose: 0,
      common: { rise: 60, hold: 1, width: 5, gather: 0.05, stagger: 0.02 },
      locks: [
        ["front", [0, 40], [[4, 20, 6]], { side: "one" }],
        ["top", [10, 72], [[6, 45, 6]], { side: "one" }],
        ["top side", [60, 55], [[52, 30, 6]]],
        ["side", [90, 20], [[96, -12, 6]]],
        ["crown", [180, 58], [[180, 20, 6]], { side: "one" }],
        ["back", [150, 10], [[158, -25, 6]]],
        ["nape", [165, -28], [[170, -48, 3.6]]],
      ],
    }),
  },
  crewCut: {
    length: 26,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      loose: 0.02,
      common: { width: 6 },
      locks: [
        [
          "front",
          [0, 38],
          [[0, 56, 20]],
          { side: "one", rise: 68, hold: 0.8, gather: 0.25 },
        ],
        [
          "top",
          [0, 70],
          [[0, 82, 20]],
          { side: "one", rise: 68, hold: 0.8, gather: 0.25 },
        ],
        [
          "top side",
          [55, 48],
          [[58, 60, 16]],
          { length: 0.7, rise: 68, hold: 0.8, gather: 0.25 },
        ],
        [
          "crown",
          [180, 60],
          [[180, 40, 14]],
          { side: "one", length: 0.7, rise: 68, hold: 0.8, gather: 0.25 },
        ],
        [
          "ridge",
          [84, 42],
          [[94, 39, 30]],
          { length: 0.5, rise: 80, hold: 0.8, gather: 0.1 },
        ],
        [
          "ridge back",
          [148, 44],
          [[153, 40, 30]],
          { length: 0.5, rise: 80, hold: 0.8, gather: 0.1 },
        ],
        [
          "sides",
          [90, 14],
          [[97, -15, 5]],
          { length: 0.32, rise: 35, gather: 0.1 },
        ],
        [
          "side front",
          [66, 26],
          [[76, 4, 5]],
          { length: 0.32, rise: 35, gather: 0.1 },
        ],
        [
          "back",
          [165, 15],
          [[170, -20, 5]],
          { length: 0.416, rise: 35, gather: 0.1 },
        ],
        [
          "nape",
          [160, -25],
          [[166, -48, 4]],
          { length: 0.224, rise: 35, gather: 0.1 },
        ],
      ],
    }),
  },
  crop: {
    length: 35,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      common: { rise: 38, width: 9, gather: 0.3 },
      locks: [
        [
          "front",
          [0, 40],
          [[14, 22, 10]],
          { side: "one", length: 0.87, stagger: 0.3 },
        ],
        ["top", [10, 72], [[16, 45, 10]], { side: "one", stagger: 0.12 }],
        ["top side", [60, 55], [[52, 30, 9]]],
        ["side", [90, 20], [[96, -12, 9]]],
        ["crown", [180, 58], [[180, 20, 9]], { side: "one" }],
        ["back", [150, 10], [[158, -25, 9]]],
        ["nape", [165, -28], [[170, -48, 5.4]]],
      ],
    }),
  },
  frenchCrop: {
    length: 55,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      locks: [
        [
          "fringe",
          [0, 44],
          [
            [0, 26, 8],
            [0, 12, 6],
          ],
          {
            side: "one",
            length: 0.75,
            rise: 40,
            width: 9,
            gather: 0.55,
            stagger: 0.2,
          },
        ],
        [
          "top",
          [0, 76],
          [[0, 48, 11]],
          { side: "one", rise: 40, width: 9, gather: 0.55, stagger: 0.2 },
        ],
        [
          "top side",
          [45, 50],
          [[38, 28, 8]],
          { length: 0.8, rise: 40, width: 9, gather: 0.55, stagger: 0.2 },
        ],
        [
          "crown",
          [180, 60],
          [[180, 24, 9]],
          {
            side: "one",
            length: 0.6,
            rise: 40,
            width: 9,
            gather: 0.55,
            stagger: 0.2,
          },
        ],
        [
          "crown low",
          [180, 38],
          [[180, 12, 6]],
          {
            side: "one",
            length: 0.35,
            rise: 40,
            width: 9,
            gather: 0.55,
            stagger: 0.2,
          },
        ],
        [
          "sides",
          [90, 14],
          [[97, -15, 5]],
          { length: 0.16, rise: 35, width: 6, gather: 0.1 },
        ],
        [
          "side front",
          [66, 26],
          [[76, 4, 5]],
          { length: 0.16, rise: 35, width: 6, gather: 0.1 },
        ],
        [
          "back",
          [165, 15],
          [[170, -20, 5]],
          { length: 0.208, rise: 35, width: 6, gather: 0.1 },
        ],
        [
          "nape",
          [160, -25],
          [[166, -48, 4]],
          { length: 0.112, rise: 35, width: 6, gather: 0.1 },
        ],
      ],
    }),
  },
  sidePart: {
    length: 95,
    curl: "I",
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
          [0, 38],
          [
            [50, 45, 16],
            [85, 22, 9],
            [105, 5, 4],
          ],
          { side: "one", rise: 50 },
        ],
        [
          "sweep back",
          [-60, 80],
          [
            [80, 62, 13],
            [115, 28, 7],
            [125, 8, 4],
          ],
          { side: "one", rise: 40 },
        ],
        [
          "far side",
          [80, 40],
          [
            [100, 18, 5],
            [115, 0, 3],
          ],
          { side: "one", length: 0.55, rise: 25 },
        ],
        [
          "part side",
          [-55, 42],
          [
            [-85, 25, 4],
            [-105, 5, 3],
          ],
          { side: "one", length: 0.45, rise: 25 },
        ],
        [
          "sideburn",
          [90, 8],
          [[102, -8, 3]],
          { length: 0.32, rise: 20, width: 8 },
        ],
        [
          "crown",
          [180, 60],
          [
            [180, 20, 6],
            [180, -10, 3],
          ],
          { side: "one", length: 0.6, rise: 25 },
        ],
        [
          "nape",
          [155, -8],
          [[165, -40, 3]],
          { length: 0.32, rise: 20, width: 9 },
        ],
      ],
    }),
  },
  slickBack: {
    length: 120,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      loose: 0.01,
      locks: [
        [
          "front",
          [0, 36],
          [
            [0, 75, 13],
            [180, 60, 8],
            [180, 20, 5],
          ],
          { side: "one", rise: 65 },
        ],
        [
          "temple",
          [45, 34],
          [
            [75, 46, 7],
            [118, 28, 5],
            [142, 0, 4],
            [150, -28, 3],
          ],
          { rise: 35 },
        ],
        [
          "sides",
          [85, 14],
          [
            [112, 10, 4],
            [134, -12, 3],
            [142, -32, 3],
          ],
          { length: 0.7, rise: 18 },
        ],
        [
          "sideburn",
          [82, -6],
          [
            [83, 8, 3],
            [102, 10, 4],
            [120, 2, 4],
          ],
          { length: 0.45, rise: 18 },
        ],
        [
          "crown",
          [180, 65],
          [
            [180, 15, 6],
            [180, -25, 4],
          ],
          { side: "one", length: 0.8, rise: 25 },
        ],
        [
          "nape",
          [155, -8],
          [[168, -42, 3]],
          { length: 0.35, rise: 18, width: 9 },
        ],
      ],
    }),
  },
  quiff: {
    length: 90,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      parts: {
        sides: [
          [-56, -20],
          [-52, 30],
          [-75, 46],
          [-110, 48],
          [-150, 44],
          [180, 42],
          [150, 44],
          [110, 48],
          [75, 46],
          [52, 30],
          [56, -20],
        ],
      },
      locks: [
        [
          "front",
          [0, 37],
          [
            [0, 56, 40],
            [0, 80, 32],
            [180, 75, 16],
          ],
          { side: "one", rise: 82, hold: 0.5 },
        ],
        [
          "front side",
          [34, 38],
          [
            [42, 58, 28],
            [60, 78, 20],
          ],
          { rise: 45, hold: 0.4 },
        ],
        [
          "top",
          [0, 74],
          [
            [180, 76, 16],
            [180, 50, 6],
          ],
          { side: "one", rise: 50 },
        ],
        [
          "crown",
          [180, 60],
          [[180, 25, 5]],
          { side: "one", length: 0.6, rise: 22 },
        ],
        [
          "sides",
          [90, 14],
          [[97, -15, 5]],
          { length: 0.14, rise: 35, width: 6, gather: 0.1 },
        ],
        [
          "side front",
          [66, 26],
          [[76, 4, 5]],
          { length: 0.14, rise: 35, width: 6, gather: 0.1 },
        ],
        [
          "back",
          [165, 15],
          [[170, -20, 5]],
          { length: 0.182, rise: 35, width: 6, gather: 0.1 },
        ],
        [
          "nape",
          [160, -25],
          [[166, -48, 4]],
          { length: 0.098, rise: 35, width: 6, gather: 0.1 },
        ],
      ],
    }),
  },
  mohawk: {
    length: 85,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      parts: {
        rightEdge: [
          [15, 30],
          [22, 50],
          [90, 74],
          [158, 50],
          [165, 20],
          [168, -10],
          [170, -40],
        ],
        leftEdge: [
          [-15, 30],
          [-22, 50],
          [-90, 74],
          [-158, 50],
          [-165, 20],
          [-168, -10],
          [-170, -40],
        ],
      },
      loose: 0,
      locks: [
        [
          "front",
          [0, 40],
          [[0, 43, 300]],
          {
            side: "one",
            rise: 88,
            hold: 1,
            width: 8,
            gather: 0.4,
            stagger: 0.12,
          },
        ],
        [
          "top",
          [0, 72],
          [[0, 75, 300]],
          {
            side: "one",
            rise: 88,
            hold: 1,
            width: 8,
            gather: 0.4,
            stagger: 0.12,
          },
        ],
        [
          "crown",
          [180, 72],
          [[180, 69, 300]],
          {
            side: "one",
            rise: 88,
            hold: 1,
            width: 8,
            gather: 0.4,
            stagger: 0.12,
          },
        ],
        [
          "back",
          [180, 35],
          [[180, 32, 300]],
          {
            side: "one",
            length: 0.85,
            rise: 88,
            hold: 1,
            width: 8,
            gather: 0.4,
            stagger: 0.12,
          },
        ],
        [
          "nape",
          [180, -5],
          [[180, -9, 300]],
          {
            side: "one",
            length: 0.7,
            rise: 88,
            hold: 1,
            width: 8,
            gather: 0.4,
            stagger: 0.12,
          },
        ],
        [
          "shaved front",
          [35, 40],
          [[45, 20, 4]],
          { length: 0.045, rise: 40, width: 6, gather: 0.05 },
        ],
        [
          "shaved top",
          [80, 62],
          [[88, 30, 4]],
          { length: 0.045, rise: 40, width: 6, gather: 0.05 },
        ],
        [
          "shaved side",
          [95, 15],
          [[100, -10, 4]],
          { length: 0.045, rise: 40, width: 6, gather: 0.05 },
        ],
        [
          "shaved back",
          [140, 20],
          [[145, -10, 4]],
          { length: 0.045, rise: 40, width: 6, gather: 0.05 },
        ],
        [
          "shaved nape",
          [155, -20],
          [[160, -40, 4]],
          { length: 0.045, rise: 40, width: 6, gather: 0.05 },
        ],
      ],
    }),
  },
  undercut: {
    length: 150,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      parts: {
        undercut: [
          [-56, -20],
          [-52, 30],
          [-75, 46],
          [-110, 48],
          [-150, 44],
          [180, 42],
          [150, 44],
          [110, 48],
          [75, 46],
          [52, 30],
          [56, -20],
        ],
      },
      locks: [
        [
          "front",
          [0, 38],
          [
            [10, 66, 18],
            [120, 74, 10],
            [150, 45, 6],
          ],
          { side: "one", rise: 65 },
        ],
        [
          "front right",
          [40, 38],
          [
            [70, 58, 12],
            [125, 52, 7],
          ],
          { side: "one", rise: 30 },
        ],
        [
          "front left",
          [-40, 38],
          [
            [-50, 66, 14],
            [-140, 74, 9],
            [-170, 45, 6],
          ],
          { side: "one", rise: 35 },
        ],
        [
          "crown",
          [180, 64],
          [[180, 38, 7]],
          { side: "one", length: 0.7, rise: 25 },
        ],
        [
          "shaved side",
          [90, 20],
          [[97, -10, 4]],
          { length: 0.04, rise: 35, width: 6, gather: 0.05 },
        ],
        [
          "shaved back",
          [160, 15],
          [[165, -15, 4]],
          { length: 0.04, rise: 35, width: 6, gather: 0.05 },
        ],
        [
          "shaved nape",
          [160, -25],
          [[165, -45, 4]],
          { length: 0.04, rise: 35, width: 6, gather: 0.05 },
        ],
      ],
    }),
  },
  pixie: {
    length: 80,
    curl: "I",
    hairline: "round",
    style: designHumanHair({
      common: { width: 11, gather: 0.6, stagger: 0.2 },
      locks: [
        [
          "fringe",
          [-10, 44],
          [
            [14, 32, 13],
            [34, 14, 7],
          ],
          { side: "one", length: 0.95, rise: 45 },
        ],
        [
          "top",
          [-40, 74],
          [
            [40, 58, 14],
            [66, 34, 9],
          ],
          { side: "one", rise: 45 },
        ],
        [
          "right",
          [70, 38],
          [
            [82, 14, 6],
            [88, -6, 4],
          ],
          { side: "one", length: 0.75, rise: 25 },
        ],
        [
          "left",
          [-62, 38],
          [
            [-82, 14, 6],
            [-88, -6, 4],
          ],
          { side: "one", length: 0.7, rise: 25 },
        ],
        ["ear", [95, 10], [[104, -10, 4]], { length: 0.45, rise: 20 }],
        [
          "crown",
          [180, 66],
          [
            [180, 30, 13],
            [180, 5, 8],
          ],
          { side: "one", length: 0.85, rise: 45 },
        ],
        ["nape", [160, -12], [[166, -42, 4]], { length: 0.4, rise: 20 }],
      ],
    }),
  },
} satisfies Readonly<Record<string, IHumanHairLook>>;
