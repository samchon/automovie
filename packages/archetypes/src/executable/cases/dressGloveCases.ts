import { AutoMovieArchetypeDressGlove } from "../../models/props/equipment/AutoMovieArchetypeDressGlove";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeDressGlove.REFERENCE;

const glove = (
  kind: AutoMovieArchetypeDressGlove.Kind,
  side: "left" | "right",
  changes: Partial<Record<AutoMovieArchetypeDressGlove.Dimension, number>> = {},
) =>
  AutoMovieArchetypeDressGlove.create({
    location: { file: "src/executable/cases/dressGloveCases.ts", line: 17, column: 3 },
    kind,
    side,
    ...REFERENCE[kind],
    ...changes,
  });

/** The room for a hand: through the cuff, across the palm and up a finger. */
const HOLLOW: readonly IArchetypePromise[] = [
  {
    name: "nothing closes the glove between its cuff and its palm",
    read: { type: "crossings", from: { at: { y: -0.01 } }, to: { at: { y: 0.1 } } },
    most: 0,
  },
  {
    name: "the middle finger opens into the palm",
    read: { type: "crossings", from: { at: { x: 0.01125, y: 0.1 } }, to: { at: { x: 0.01125, y: 0.19 } } },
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
      facingPromise("cuffOpening", "y", 180),
      facingPromise("wear", "y", 0),
      facingPromise("middleTipPull", "y", 0),
      {
        name: "the thumb of a left glove stands out toward its left",
        read: { type: "distance", from: { at: {} }, to: { parts: ["digit1"], align: { x: "max" } }, along: "x" },
        least: { read: { type: "dimension", id: "palmWidth" }, times: 0.5 },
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
        name: "the thumb of a right glove stands out toward its right",
        read: { type: "distance", from: { at: {} }, to: { parts: ["digit1"], align: { x: "min" } }, along: "x" },
        most: { read: { type: "dimension", id: "palmWidth" }, times: -0.5 },
      },
    ],
  },
  "dressGlove-medical-left": {
    create: () => glove("medical", "left"),
    promises: [RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "cuffLength", ["cuff"])],
  },
  ...refusalCases((change: Partial<Record<AutoMovieArchetypeDressGlove.Dimension, number>>) => glove("knit", "left", change), {
    "dressGlove-without-mass": [{ mass: 0 }, "A weighed glove."],
    "dressGlove-stalls-past-the-palm": [{ palmDepth: 0.02 }, "The finger stalls stand within the palm's depth."],
    "dressGlove-deeper-than-wide": [{ palmDepth: 0.1 }, "A palm is no deeper than it is wide."],
    "dressGlove-stall-all-wall": [{ thickness: 0.006 }, "A finger stall is wider than its wall."],
    "dressGlove-little-finger-all-tip": [{ handLength: 0.08 }, "The little finger is longer than its round end."],
  }),
};
