import { AutoMovieArchetypeDressGlove } from "../../templates/props/AutoMovieArchetypeDressGlove";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeDressGlove.REFERENCE;

const glove = (
  kind: AutoMovieArchetypeDressGlove.Kind,
  side: "left" | "right",
  changes: Partial<Record<AutoMovieArchetypeDressGlove.Dimension, number>> = {},
) => {
  const { mass: kg, ...rest } = { ...REFERENCE[kind], ...changes };
  return asPartCase("case", AutoMovieArchetypeDressGlove.part({ kind, side, ...rest, kg }));
};

/** The room for a hand: through the cuff, across the palm and up a finger. */
const HOLLOW: readonly IArchetypePromise[] = [
  {
    name: "nothing closes the glove between its cuff and its palm",
    read: { type: "crossings", from: { at: { y: -0.01 } }, to: { at: { y: 0.1 } } },
    most: 0,
  },
  {
    name: "the middle finger opens into the palm",
    read: { type: "crossings", from: { at: { x: -0.01125, y: 0.1 } }, to: { at: { x: -0.01125, y: 0.19 } } },
    most: 0,
  },
];

/** What the leather, knit and medical gloves promise. */
export const dressGloveCases: Readonly<Record<string, IArchetypeCase>> = {
  "dressGlove-leather-left": {
    create: () => glove("leather", "left"),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "cuffLength", ["cuff"]),
      spanPromise("z", "palmDepth", ["cuff"]),
      ...HOLLOW,
      facingPromise("cuffMouth", "y", 180),
      facingPromise("wear", "y", 0),
      facingPromise("middleTipPull", "y", 0),
      {
        name: "the thumb of a left glove, its palm in front, stands out toward -X",
        read: { type: "distance", from: { at: {} }, to: { parts: ["digit1"], align: { x: "min" } }, along: "x" },
        most: { read: { type: "dimension", id: "palmWidth" }, times: -0.5 },
      },
    ],
  },
  "dressGlove-knit-right": {
    create: () => glove("knit", "right"),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "palmWidth", ["palm"]),
      {
        name: "the thumb of a right glove, its palm in front, stands out toward +X",
        read: { type: "distance", from: { at: {} }, to: { parts: ["digit1"], align: { x: "max" } }, along: "x" },
        least: { read: { type: "dimension", id: "palmWidth" }, times: 0.5 },
      },
    ],
  },
  "dressGlove-medical-left": {
    create: () => glove("medical", "left"),
    promises: [RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "cuffLength", ["cuff"])],
  },
  "dressGlove-small": {
    create: () =>
      AutoMovieArchetypeDressGlove.part({
        kind: "leather",
        side: "right",
        handLength: 0.17,
        palmWidth: 0.078,
        palmDepth: 0.045,
        cuffLength: 0.04,
        thickness: 0.0012,
        kg: 0.045,
        build: { short: { index: 2, middle: 1, ring: 2, little: 4 } },
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "palmWidth", ["palm"]),
      {
        name: "the middle finger ends as far below a hand's length above the cuff as its author cut it",
        read: { type: "distance", from: { at: {} }, to: { site: "middleTipPull" }, along: "y" },
        equals: 0.20025,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases((change: Partial<Record<AutoMovieArchetypeDressGlove.Dimension, number>>) => glove("knit", "left", change), {
    "dressGlove-without-mass": [{ mass: 0 }, "A weighed glove."],
    "dressGlove-stalls-past-the-palm": [{ palmDepth: 0.02 }, "The finger stalls stand within the palm's depth."],
    "dressGlove-stall-all-wall": [{ thickness: 0.008 }, "A finger stall is wider than its wall."],
    "dressGlove-little-finger-all-tip": [{ handLength: 0.08 }, "The little finger is longer than its round end."],
  }),
};
