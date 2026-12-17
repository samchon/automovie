import { AutoMovieArchetypeLadder } from "../../architecture/structure/AutoMovieArchetypeLadder";
import type { IArchetypeCase } from "./IArchetypeCase";

const LEANING: AutoMovieArchetypeLadder.IParams = {
  kind: "leaning",
  rungs: 8,
  spacing: 0.3,
  width: 0.35,
  rungDiameter: 0.03,
  mass: 1,
};

/** Ladders whose rail, rung and foot placements OSHA 1926.1053 states. */
export const ladderCases: Readonly<Record<string, IArchetypeCase>> = {
  "ladder-leaning-8-rungs": {
    create: () => AutoMovieArchetypeLadder.create(LEANING),
    promises: [
      {
        name: "a rail runs nine spacings, one more than the rungs",
        read: { type: "size", site: "leftRail", of: "length" },
        equals: 9 * 0.3,
      },
      {
        name: "the first rung is one spacing above the foot",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rung1" },
        },
        equals: 0.3,
        within: 1e-9,
      },
      {
        name: "the rungs are one spacing apart",
        read: {
          type: "distance",
          from: { site: "rung4" },
          to: { site: "rung5" },
        },
        equals: 0.3,
        within: 1e-9,
      },
      {
        name: "a rung spans the clear width between the rails",
        read: { type: "size", site: "rung3", of: "length" },
        equals: 0.35,
      },
      {
        name: "the rails stand half a width and a radius to each side",
        read: {
          type: "distance",
          from: { site: "rightRail" },
          to: { site: "leftRail" },
          along: "x",
        },
        equals: 0.35 + 0.03,
        within: 1e-9,
      },
    ],
  },
  "ladder-fixed-4-rungs": {
    create: () =>
      AutoMovieArchetypeLadder.create({
        kind: "fixed",
        rungs: 4,
        spacing: 0.3,
        width: 0.45,
        rungDiameter: 0.03,
        mass: 2,
      }),
    promises: [
      {
        name: "the top rung is four spacings up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rung4" },
          along: "y",
        },
        equals: 1.2,
        within: 1e-9,
      },
    ],
  },
};
