import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import type { IArchetypeCase } from "./IArchetypeCase";

/** The facts that make each kind of table right beyond what every model keeps. */
export const tableCases: Readonly<Record<string, IArchetypeCase>> = {
  "table-bar": {
    create: () => AutoMovieArchetypeTable.create({ kind: "bar" }),
    promises: [
      {
        name: "a bar counter leaves 12 in of knee room under its top's front (NKBA Guideline 9)",
        read: {
          type: "distance",
          from: { parts: ["base"], align: { z: "max" } },
          to: { parts: ["top"], align: { z: "max" } },
          along: "z",
        },
        equals: 12 * AutoMovieArchetypeUnits.INCH,
        within: 1e-3,
      },
      {
        name: "the base reaches the top's back edge, so the knee room is on the sitting side only",
        read: {
          type: "distance",
          from: { parts: ["base"], align: { z: "min" } },
          to: { parts: ["top"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  "table-service-counter-length36": {
    create: () =>
      AutoMovieArchetypeTable.create({
        kind: "serviceCounter",
        size: "length36",
      }),
    promises: [
      {
        name: "the 36 in service counter's top is 36 in long (Delfield)",
        read: { type: "size", site: "top", of: "width" },
        equals: 36 * AutoMovieArchetypeUnits.INCH,
        within: 1e-12,
      },
      {
        name: "the stacking site runs to the edge of the top",
        read: {
          type: "distance",
          from: { site: "stack", u: 1 },
          to: { parts: ["top"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
};
