import { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IArchetypeCase } from "./IArchetypeCase";

const IN: number = AutoMovieArchetypeUnits.INCH;

/** A pole and an overhead rail stand at the Duluth specification's 70 in. */
export const handholdCases: Readonly<Record<string, IArchetypeCase>> = {
  "handhold-pole-70-in": {
    create: () => AutoMovieArchetypeHandhold.create({ kind: "pole" }, 3),
    promises: [
      {
        name: "the pole rises 70 in",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 70 * IN,
        within: 1e-3,
      },
      {
        name: "the pole is 70 in long",
        read: { type: "size", site: "pole", of: "length" },
        equals: 70 * IN,
        within: 1e-3,
      },
    ],
  },
  "handhold-strap-rail-70-in": {
    create: () => AutoMovieArchetypeHandhold.create({ kind: "strap" }, 3),
    promises: [
      {
        name: "the overhead rail stands 70 in up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rail" },
          along: "y",
        },
        equals: 70 * IN,
        within: 1e-3,
      },
      {
        name: "a strap hangs below the rail",
        read: {
          type: "distance",
          from: { site: "rail" },
          to: { site: "strap" },
          along: "y",
        },
        most: 0,
      },
    ],
  },
};
