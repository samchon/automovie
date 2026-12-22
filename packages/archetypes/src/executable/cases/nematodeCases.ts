import { AutoMovieArchetypeNematode } from "../../models/animals/wildlife/AutoMovieArchetypeNematode";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeNematode.REFERENCE;
const nematode = (
  changes: Partial<Record<AutoMovieArchetypeNematode.Dimension, number>> = {},
) =>
  AutoMovieArchetypeNematode.create({
    location: { file: "src/executable/cases/nematodeCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a body wave needs of the roundworm. */
export const nematodeCases: Readonly<Record<string, IArchetypeCase>> = {
  "nematode-rest": {
    create: () => nematode(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      spanPromise("z", "length"),
      spanPromise("y", "diameter"),
      {
        name: "the head's tip is at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: 0,
      },
    ],
  },
  "nematode-bent": {
    create: () => nematode(),
    state: { segment6: 30 },
    promises: [
      {
        name: "the bend stays on the line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "segment6" },
          along: "x",
        },
        equals: 0,
      },
      {
        name: "the body behind the bend leaves the line by the hinge's angle",
        read: {
          type: "angle",
          from: { from: { site: "segment6" }, to: { site: "segment11" } },
          to: "z",
        },
        equals: 150,
        within: 1e-6,
      },
    ],
  },
  "nematode-thicker-than-a-link": {
    create: () => nematode({ diameter: 0.03 }),
    refused: "A link is longer than it is thick.",
  },
};
