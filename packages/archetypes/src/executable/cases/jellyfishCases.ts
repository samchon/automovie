import { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeJellyfish.REFERENCE;
const jellyfish = (
  changes: Partial<Record<AutoMovieArchetypeJellyfish.Dimension, number>> = {},
) =>
  AutoMovieArchetypeJellyfish.create({
    location: { file: "src/executable/cases/jellyfishCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a pulse needs of the jellyfish. */
export const jellyfishCases: Readonly<Record<string, IArchetypeCase>> = {
  "jellyfish-rest": {
    create: () => jellyfish(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "bellDiameter", ["bell"]),
      {
        name: "the bell leads by its height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["bell"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "bellHeight" } },
      },
      {
        name: "the tentacles trail by their length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["thread1"], align: { z: "min" } },
          along: "z",
        },
        most: { read: { type: "dimension", id: "tentacleLength" }, times: -0.99 },
      },
      {
        name: "the first tentacle hangs from the left margin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["thread1"] },
          along: "x",
        },
        least: 0.05,
      },
    ],
  },
  "jellyfish-wall-as-thick-as-the-bell": {
    create: () => jellyfish({ bellHeight: 0.01 }),
    refused: "The bell is hollow under its top.",
  },
};
