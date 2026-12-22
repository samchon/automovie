import { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeSquid.REFERENCE;
const squid = (
  changes: Partial<Record<AutoMovieArchetypeSquid.Dimension, number>> = {},
) =>
  AutoMovieArchetypeSquid.create({
    location: { file: "src/executable/cases/squidCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a jet needs of the squid. */
export const squidCases: Readonly<Record<string, IArchetypeCase>> = {
  "squid-rest": {
    create: () => squid(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "finSpan", ["fins"]),
      {
        name: "the mantle's tip leads by its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["mantle"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "mantleLength" } },
      },
      {
        name: "the tentacles reach farther back than the arms",
        read: {
          type: "distance",
          from: { parts: ["limb1"], align: { z: "min" } },
          to: { parts: ["leftLimb"], align: { z: "min" } },
          along: "z",
        },
        most: -0.05,
      },
      {
        name: "the funnel is under the head",
        read: {
          type: "distance",
          from: { parts: ["head"] },
          to: { parts: ["funnel"] },
          along: "y",
        },
        most: 0,
      },
    ],
  },
  "squid-fins-inside-the-mantle": {
    create: () => squid({ finSpan: 0.05 }),
    refused: "The fins reach beyond the mantle.",
  },
};
