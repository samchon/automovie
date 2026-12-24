import { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const headphones = (
  kind: AutoMovieArchetypeHeadphones.Kind,
  changes: Partial<Record<AutoMovieArchetypeHeadphones.Dimension, number>> = {},
) =>
  AutoMovieArchetypeHeadphones.create({
    location: {
      file: "src/executable/cases/headphonesCases.ts",
      line: 14,
      column: 3,
    },
    kind,
    ...AutoMovieArchetypeHeadphones.REFERENCE[kind],
    ...changes,
  });

/** A child's small pair of an author's own, its pads and turn stated. */
const OWN: Readonly<Record<AutoMovieArchetypeHeadphones.Dimension, number>> = {
  width: 0.13,
  cupDiameter: 0.055,
  cupDepth: 0.02,
  bandHeight: 0.1,
  bandThickness: 0.003,
  stretch: 0.01,
  swivel: 45,
  padThickness: 0.02,
  crownPad: 0.006,
  mass: 0.12,
};
/** The two ear seats stand the stated width apart and face each other. */
const WORN: readonly IArchetypePromise[] = [
  RESTING_PROMISE,
  MASS_PROMISE,
  {
    name: "the pads leave the stated width between them",
    read: {
      type: "distance",
      from: { site: "rightEarSeat" },
      to: { site: "leftEarSeat" },
      along: "x",
    },
    equals: { read: { type: "dimension", id: "width" } },
  },
  facingPromise("leftEarSeat", "x", 180),
  facingPromise("rightEarSeat", "x", 0),
  facingPromise("headWear", "y", 180),
];

/** What the over-ear and on-ear headphones promise. */
export const headphonesCases: Readonly<Record<string, IArchetypeCase>> = {
  "headphones-overEar": {
    create: () => headphones("overEar"),
    promises: WORN,
  },
  "headphones-onEar": { create: () => headphones("onEar"), promises: WORN },
  "headphones-own-sizes": {
    create: () => headphones("onEar", OWN),
    promises: [...WORN, spanPromise("x", "padThickness", ["cushionLeft"])],
  },
  "headphones-own-sizes-turned": {
    create: () => headphones("onEar", OWN),
    state: travelEndState("cupSwivel"),
    promises: [
      travelPromise("cupSwivel"),
      facingPromise("leftEarSeat", "x", 135),
      facingPromise("rightEarSeat", "x", 45),
    ],
  },
  "headphones-stretched": {
    create: () => headphones("overEar"),
    state: ({ affordances }) => ({
      headbandStretch: affordances.find(({ id }) => id === "headbandStretch")!
        .travel!,
    }),
    promises: [
      travelPromise("headbandStretch"),
      {
        name: "the band's sleeve still reaches below the top of its arm",
        read: {
          type: "distance",
          from: { parts: ["sleeveLeft"], align: { y: "min" } },
          to: { parts: ["armLeft"], align: { y: "max" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the arm stays in the middle of its sleeve",
        read: {
          type: "distance",
          from: { parts: ["sleeveLeft"] },
          to: { parts: ["armLeft"] },
          along: "x",
        },
        equals: 0,
      },
    ],
  },
  "headphones-swivelled": {
    create: () => headphones("overEar"),
    state: { cupSwivel: 90 },
    promises: [
      travelPromise("cupSwivel"),
      facingPromise("leftEarSeat", "z", 180),
      facingPromise("rightEarSeat", "z", 180),
      {
        name: "the flat cups stay apart",
        read: { type: "gap", from: ["cupLeft"], to: ["cupRight"] },
        least: 0.001,
      },
    ],
  },
  "headphones-swivel-past-its-stop": {
    create: () => headphones("overEar"),
    state: { cupSwivel: 100 },
    refused: "Coordinate outside travel on cupSwivel",
  },
  ...refusalCases((change: Partial<Record<AutoMovieArchetypeHeadphones.Dimension, number>>) => headphones("overEar", change), {
    "headphones-flat-cups-that-meet": [{ width: 0.01 }, "cupLeft enters"],
    "headphones-pad-wider-than-its-cup": [{ padThickness: 0.05 }, "A pad lies round within its cup's edge."],
    "headphones-band-thicker-than-a-cup": [{ bandThickness: 0.02 }, "The band is no thicker than a cup is deep."],
    "headphones-arch-into-its-arms": [{ bandHeight: 0.04 }, "The arch rises above the arms by more than its padding."],
    "headphones-swivel-past-flat": [{ swivel: 100 }, "A quarter turn lays a cup flat."],
  }),
};
