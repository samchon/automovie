import type { IHumanAppearanceLook } from "./IHumanAppearanceLook";

/**
 * Varied short looks for inspections that need a dressed head, such as
 * garments. Each differs in cut, length, dye and brow width or coverage.
 *
 * The 18 mm crop is the GPU-inspected R4 pilot. The other cuts share its
 * root sites and card width, so shorter hair covers proportionally less
 * scalp. Their coverage, shading and close-view appearance are unqualified.
 */
export const HUMAN_APPEARANCE_LOOKS: readonly IHumanAppearanceLook[] = [
  {
    name: "brown crop",
    choice: {
      hair: {
        style: "crop",
        length: 18,
        curl: "I",
        hairline: "round",
        color: "brown",
      },
      browPair: { left: { color: "brown" }, right: { color: "brown" } },
    },
  },
  {
    name: "black short",
    choice: {
      hair: {
        style: "short",
        length: 18,
        curl: "I",
        hairline: "round",
        color: "black",
      },
      browPair: {
        left: { color: "black", thickness: 1.3, density: 0.95 },
        right: { color: "black", thickness: 1.3, density: 0.95 },
      },
    },
  },
  {
    name: "blond crop",
    choice: {
      hair: {
        style: "crop",
        length: 12,
        curl: "I",
        hairline: "round",
        color: "blond",
      },
      browPair: {
        left: { color: "blond", thickness: 0.8, density: 0.7 },
        right: { color: "blond", thickness: 0.8, density: 0.7 },
      },
    },
  },
  {
    name: "red short",
    choice: {
      hair: {
        style: "short",
        length: 15,
        curl: "I",
        hairline: "round",
        color: "red",
      },
      browPair: { left: { color: "red" }, right: { color: "red" } },
    },
  },
  {
    name: "gray crop",
    choice: {
      hair: {
        style: "crop",
        length: 14,
        curl: "I",
        hairline: "round",
        color: "gray",
      },
      browPair: {
        left: { color: "gray", thickness: 1.1, density: 0.75 },
        right: { color: "gray", thickness: 1.1, density: 0.75 },
      },
    },
  },
  {
    name: "shaved",
    choice: {
      hair: {
        style: "crop",
        length: 0,
        curl: "I",
        hairline: "round",
        color: "brown",
      },
      browPair: {
        left: { color: "brown", thickness: 0.7 },
        right: { color: "brown", thickness: 0.7 },
      },
    },
  },
];
