import { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeHammock.REFERENCE;
const hammock = (
  changes: Partial<Record<AutoMovieArchetypeHammock.Dimension, number>> = {},
) =>
  AutoMovieArchetypeHammock.create({
    location: { file: "src/executable/cases/hammockCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a sleeper needs of the hammock. */
export const hammockCases: Readonly<Record<string, IArchetypeCase>> = {
  "hammock-rest": {
    create: () => hammock(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      facingPromise("bed", "y", 0),
      facingPromise("hanger", "x", 0),
      {
        name: "the swing's axis runs at the anchors' height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hanger" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "anchorHeight" } },
      },
      {
        name: "the cloth hangs lowest its sag under its own ends",
        read: {
          type: "distance",
          from: { parts: ["cloth"], align: { y: "min" } },
          to: { parts: ["cloth"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "sag" }, times: 1, plus: { read: { type: "dimension", id: "bedThickness" } } },
      },
    ],
  },
  "hammock-swung": {
    create: () => hammock(),
    state: travelEndState("hanger"),
    promises: [
      travelPromise("hanger"),
      {
        name: "the swing leaves the axis where it was",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hanger" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "anchorHeight" } },
      },
      {
        name: "the bed swings aside",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "bed" },
          along: "z",
        },
        most: -0.1,
      },
    ],
  },
  "hammock-on-the-ground": {
    create: () => hammock({ sag: 0.95 }),
    refused: "The cloth hangs clear of the ground.",
  },
};
