import { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const REFERENCE = AutoMovieArchetypeHarp.REFERENCE;
const harp = (
  changes: Partial<Record<AutoMovieArchetypeHarp.Dimension, number>> = {},
) =>
  AutoMovieArchetypeHarp.create({
    location: { file: "src/executable/cases/harpCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a harpist needs of the harp. */
export const harpCases: Readonly<Record<string, IArchetypeCase>> = {
  "harp-rest": {
    create: () => harp(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "a string stands upright",
        read: { type: "angle", from: { site: "string60", axis: "x" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the lowest string is longer than the highest",
        read: { type: "size", site: "string48", of: "length" },
        least: { read: { type: "size", site: "string84", of: "length" }, times: 2 },
      },
      {
        name: "the highest string is nearest the player",
        read: {
          type: "distance",
          from: { site: "string48" },
          to: { site: "string84" },
          along: "z",
        },
        most: 0,
      },
      {
        name: "the box leans on the shoulder at its stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "shoulder" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "shoulderHeight" } },
      },
    ],
  },
  "harp-shoulder-over-the-pillar": {
    create: () => harp({ shoulderHeight: 1.2 }),
    refused: "The neck does not climb toward the player.",
  },
};
