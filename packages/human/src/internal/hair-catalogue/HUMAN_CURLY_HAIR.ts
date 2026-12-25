import type { IHumanHairLook } from "./IHumanHairLook";
import { designHumanHair } from "./designHumanHair";

/** Curly and coily styles. */
export const HUMAN_CURLY_HAIR = {
  curlyCrop: {
    length: 95,
    curl: "V",
    hairline: "round",
    style: designHumanHair({
      loose: 0.08,
      locks: [
        [
          "front",
          [0, 38],
          [[0, 54, 34]],
          { side: "one", rise: 80, hold: 0.8, width: 9, gather: 0.75 },
        ],
        [
          "front side",
          [40, 40],
          [[48, 50, 34]],
          { rise: 80, hold: 0.8, width: 9, gather: 0.75 },
        ],
        [
          "top",
          [0, 72],
          [[0, 74, 34]],
          { side: "one", rise: 80, hold: 0.8, width: 9, gather: 0.75 },
        ],
        [
          "crown",
          [180, 62],
          [[180, 54, 34]],
          { side: "one", rise: 80, hold: 0.8, width: 9, gather: 0.75 },
        ],
        [
          "sides",
          [90, 14],
          [[97, -15, 5]],
          { length: 0.4, rise: 70, hold: 0.6, width: 7, gather: 0.5 },
        ],
        [
          "side front",
          [66, 26],
          [[76, 4, 5]],
          { length: 0.4, rise: 70, hold: 0.6, width: 7, gather: 0.5 },
        ],
        [
          "back",
          [165, 15],
          [[170, -20, 5]],
          { length: 0.52, rise: 70, hold: 0.6, width: 7, gather: 0.5 },
        ],
        [
          "nape",
          [160, -25],
          [[166, -48, 4]],
          { length: 0.28, rise: 70, hold: 0.6, width: 7, gather: 0.5 },
        ],
      ],
    }),
  },
  curlyBob: {
    length: 290,
    curl: "III",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
        ],
      },
      loose: 0.08,
      common: { rise: 55, width: 12, gather: 0.65, stagger: 0.25 },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 12],
            [76, 16, 14],
            [84, -14, 16],
          ],
          { length: 0.9 },
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 11],
            [80, 8, 14],
            [86, -14, 16],
          ],
          { length: 0.85 },
        ],
        [
          "top",
          [40, 78],
          [
            [78, 48, 14],
            [94, 8, 18],
          ],
        ],
        [
          "temple",
          [62, 22],
          [
            [84, 10, 10],
            [92, -10, 13],
          ],
          { length: 0.8 },
        ],
        ["side", [105, 25], [[109, -8, 14]], { length: 0.8 }],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 16],
            [160, -5, 18],
          ],
        ],
        ["nape", [155, -15], [[158, -35, 12]], { length: 0.35 }],
      ],
    }),
  },
  longCurls: {
    length: 620,
    curl: "III",
    hairline: "round",
    style: designHumanHair({
      parts: {
        middle: [
          [0, 30],
          [0, 60],
          [180, 80],
        ],
      },
      loose: 0.06,
      common: { rise: 55, width: 13, gather: 0.6, stagger: 0.2 },
      locks: [
        [
          "front",
          [4, 38],
          [
            [48, 46, 20],
            [76, 16, 20],
            [82, -14, 20],
          ],
        ],
        [
          "hairline",
          [34, 37],
          [
            [62, 34, 20],
            [80, 8, 20],
            [84, -14, 20],
          ],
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
        ],
        ["side", [105, 25], [[109, -8, 15]]],
        [
          "crown",
          [178, 72],
          [
            [165, 35, 22],
            [160, -5, 20],
          ],
        ],
        ["nape", [155, -15], [[158, -35, 10]]],
      ],
    }),
  },
  shortCoils: {
    length: 45,
    curl: "VIII",
    hairline: "round",
    style: designHumanHair({
      loose: 0.05,
      common: { rise: 88, hold: 1, width: 3, gather: 0.05, stagger: 0.04 },
      locks: [
        ["front", [0, 36], [[0, 58, 30]], { side: "one" }],
        ["front side", [42, 34], [[54, 46, 30]]],
        ["top", [0, 80], [[0, 70, 24]], { side: "one", rise: 60 }],
        ["top side", [70, 55], [[72, 50, 26]], { rise: 70 }],
        ["temple", [72, 18], [[80, 20, 30]]],
        ["sides", [98, 10], [[99, 4, 30]]],
        ["sideburn", [80, -8], [[82, -14, 30]], { length: 0.3 }],
        ["back", [180, 40], [[180, 39, 30]], { side: "one" }],
        ["back low", [150, 5], [[150, 4, 30]]],
        ["nape", [165, -28], [[166, -36, 30]], { length: 0.75 }],
      ],
    }),
  },
  afro: {
    length: 135,
    curl: "VII",
    hairline: "round",
    style: designHumanHair({
      loose: 0.1,
      common: { rise: 88, hold: 1, width: 6, gather: 0.12, stagger: 0.04 },
      locks: [
        ["front", [0, 36], [[0, 48, 82]], { side: "one" }],
        ["front side", [42, 34], [[56, 50, 82]]],
        ["top", [0, 80], [[0, 78, 85]], { side: "one" }],
        ["crown", [180, 62], [[180, 61, 85]], { side: "one" }],
        ["top side", [70, 55], [[72, 54, 85]]],
        ["temple", [72, 18], [[80, 20, 85]]],
        ["sides", [98, 10], [[99, 4, 85]]],
        ["sideburn", [80, -8], [[82, -14, 30]], { length: 0.15 }],
        ["back", [180, 40], [[180, 39, 85]], { side: "one" }],
        ["back low", [150, 5], [[150, 4, 85]]],
        ["nape", [165, -28], [[166, -36, 85]], { length: 0.75 }],
      ],
    }),
  },
  coilyFade: {
    length: 75,
    curl: "VII",
    hairline: "round",
    style: designHumanHair({
      loose: 0.05,
      locks: [
        [
          "front",
          [0, 38],
          [[0, 54, 45]],
          { side: "one", rise: 80, hold: 0.8, width: 8, gather: 0.35 },
        ],
        [
          "front side",
          [40, 40],
          [[48, 50, 45]],
          { rise: 80, hold: 0.8, width: 8, gather: 0.35 },
        ],
        [
          "top",
          [0, 72],
          [[0, 74, 45]],
          { side: "one", rise: 80, hold: 0.8, width: 8, gather: 0.35 },
        ],
        [
          "crown",
          [180, 62],
          [[180, 54, 45]],
          { side: "one", rise: 80, hold: 0.8, width: 8, gather: 0.35 },
        ],
        [
          "sides",
          [90, 14],
          [[97, -15, 5]],
          { length: 0.16, rise: 75, hold: 1, width: 3, gather: 0 },
        ],
        [
          "side front",
          [66, 26],
          [[76, 4, 5]],
          { length: 0.16, rise: 75, hold: 1, width: 3, gather: 0 },
        ],
        [
          "back",
          [165, 15],
          [[170, -20, 5]],
          { length: 0.18, rise: 75, hold: 1, width: 3, gather: 0 },
        ],
        [
          "nape",
          [160, -25],
          [[166, -48, 4]],
          { length: 0.1, rise: 75, hold: 1, width: 3, gather: 0 },
        ],
      ],
    }),
  },
} satisfies Readonly<Record<string, IHumanHairLook>>;
