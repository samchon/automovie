import { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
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
    "headphones-flat-cups-that-meet": [{ width: 0.01 }, "The two cups do not meet when they are turned flat."],
    "headphones-band-thicker-than-a-cup": [{ bandThickness: 0.02 }, "The band is no thicker than a cup is deep."],
    "headphones-arch-into-its-arms": [{ bandHeight: 0.04 }, "The arch rises above the arms by more than its padding."],
    "headphones-swivel-past-flat": [{ swivel: 100 }, "A quarter turn lays a cup flat."],
  }),
};
