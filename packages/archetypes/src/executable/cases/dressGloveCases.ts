import { AutoMovieArchetypeDressGlove } from "../../models/props/equipment/AutoMovieArchetypeDressGlove";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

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
      facingPromise("cuffOpening", "y", 180),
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
  "dressGlove-index-bent": {
    create: () => glove("leather", "left"),
    state: travelEndState("digit2Knuckle"),
    promises: [
      travelPromise("digit2Knuckle"),
      {
        name: "nothing is open at the back of the bent knuckle",
        read: { type: "crossings", from: { at: { x: -0.03375, y: 0.149, z: -0.02 } }, to: { at: { x: -0.03375, y: 0.149, z: 0 } } },
        least: 1,
      },
      facingPromise("indexTipPull", "z", 0),
      facingPromise("middleTipPull", "y", 0),
    ],
  },
  "dressGlove-thumb-bent": {
    create: () => glove("knit", "right"),
    state: travelEndState("digit1End"),
    promises: [travelPromise("digit1End")],
  },
  "dressGlove-small": {
    create: () =>
      AutoMovieArchetypeDressGlove.create({
        location: { file: "src/executable/cases/dressGloveCases.ts", line: 105, column: 7 },
        kind: "leather",
        side: "right",
        handLength: 0.17,
        palmWidth: 0.078,
        palmDepth: 0.045,
        cuffLength: 0.04,
        thickness: 0.0012,
        mass: 0.045,
        build: { phalanges: [0.45, 0.25, 0.3] },
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "palmWidth", ["palm"]),
      {
        name: "the middle finger ends a hand above the cuff",
        read: { type: "distance", from: { at: {} }, to: { site: "middleTipPull" }, along: "y" },
        equals: 0.21,
        within: 1e-9,
      },
      {
        name: "the first length of the middle finger is as its author cut it",
        read: { type: "extent", parts: ["digit3"], along: "y" },
        equals: 0.03825,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases((change: Partial<Record<AutoMovieArchetypeDressGlove.Dimension, number>>) => glove("knit", "left", change), {
    "dressGlove-without-mass": [{ mass: 0 }, "A weighed glove."],
    "dressGlove-stalls-past-the-palm": [{ palmDepth: 0.02 }, "The finger stalls stand within the palm's depth."],
    "dressGlove-deeper-than-wide": [{ palmDepth: 0.1 }, "A palm is no deeper than it is wide."],
    "dressGlove-stall-all-wall": [{ thickness: 0.006 }, "A finger stall is wider than its wall."],
    "dressGlove-little-finger-all-tip": [{ handLength: 0.08 }, "The little finger is longer than its round end."],
  }),
};
