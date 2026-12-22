import { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { facingPromise } from "./internal/facingPromise";

const REFERENCE = AutoMovieArchetypeSculptingStand.REFERENCE;
const stand = (
  changes: Partial<
    Record<AutoMovieArchetypeSculptingStand.Dimension, number>
  > = {},
) =>
  AutoMovieArchetypeSculptingStand.create({
    location: {
      file: "src/executable/cases/sculptingStandCases.ts",
      line: 13,
      column: 3,
    },
    ...REFERENCE,
    ...changes,
  });

/** What a sculptor needs of the stand. */
export const sculptingStandCases: Readonly<Record<string, IArchetypeCase>> = {
  "sculpting-stand-rest": {
    create: () => stand(),
    promises: [
      MASS_PROMISE,
      facingPromise("top", "y", 0),
      {
        name: "the work stands at the stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "sculpting-stand-turned": {
    create: () => stand(),
    state: { turn: 90 },
    promises: [
      facingPromise("rim", "x", 0),
      {
        name: "the rim goes round the axis",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rim" },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "discDiameter" }, times: 0.5 },
      },
    ],
  },
  "sculpting-stand-narrow-disc": {
    create: () => stand({ discDiameter: 0.04 }),
    refused: "The disc's edge lies clear of the column.",
  },
};
