import { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndPromise } from "./internal/travelEndPromise";

const headphones = (
  kind: AutoMovieArchetypeHeadphones.Kind,
  changes: Partial<Record<AutoMovieArchetypeHeadphones.Dimension, number>> = {},
) =>
  AutoMovieArchetypeHeadphones.create({
    location: {
      file: "src/executable/cases/headphonesCases.ts",
      line: 13,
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
      travelEndPromise("headbandStretch"),
      {
        name: "the band stays on its arm",
        read: { type: "gap", from: ["sleeveLeft"], to: ["armLeft"] },
        most: 0,
      },
    ],
  },
  "headphones-swivelled": {
    create: () => headphones("overEar"),
    state: { cupSwivel: 90 },
    promises: [
      travelEndPromise("cupSwivel"),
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
    refused: true,
  },
  "headphones-flat-cups-that-meet": {
    create: () => headphones("overEar", { width: 0.01 }),
    refused: true,
  },
};
