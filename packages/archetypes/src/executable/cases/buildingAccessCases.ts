import { AutoMovieArchetypeLadder } from "../../architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeRamp } from "../../architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeStairs } from "../../architecture/building/AutoMovieArchetypeStairs";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * Stairs, ramps and ladders. Each rises where its dimensions say it does, and a
 * ladder leans as 29 CFR 1926.1053(b)(5)(i) asks.
 */
export const buildingAccessCases: Readonly<Record<string, IArchetypeCase>> = {
  "stairs-flight": {
    create: () => AutoMovieArchetypeStairs.create({ steps: 4 }),
    promises: [
      {
        name: "each nosing is one riser up from the last",
        read: {
          type: "distance",
          from: { site: "step1" },
          to: { site: "step4" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "riser" }, times: 3 },
        within: 1e-9,
      },
      {
        name: "each nosing is one tread on from the last",
        read: {
          type: "distance",
          from: { site: "step1" },
          to: { site: "step4" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "tread" }, times: 3 },
        within: 1e-9,
      },
    ],
  },
  "ramp-slope": {
    create: () =>
      AutoMovieArchetypeRamp.create({
        slope: 1 / 12,
        rise: 0.6,
        width: 1,
        mass: 300,
      }),
    promises: [
      {
        name: "the incline's face is square to the slope of 1 in 12",
        read: {
          type: "angle",
          from: { site: "slope", axis: "y" },
          to: "y",
        },
        equals: 4.763641690726178,
        within: 1e-6,
      },
      {
        name: "the top meets the floor level of the rise",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "min" } },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "rise" } },
        within: 1e-9,
      },
    ],
  },
  "ladder-leaning": {
    create: () => AutoMovieArchetypeLadder.create({ kind: "leaning" }),
    promises: [
      {
        name: "the foot stands a quarter of the working length out",
        read: {
          type: "angle",
          from: { site: "leftRail", axis: "x" },
          to: "y",
        },
        equals: 14.477512185929925,
        within: 1e-6,
      },
    ],
  },
  "ladder-fixed": {
    create: () => AutoMovieArchetypeLadder.create({ kind: "fixed", rungs: 4 }),
    promises: [
      {
        name: "the rungs stand plumb above each other",
        read: {
          type: "distance",
          from: { site: "rung1" },
          to: { site: "rung4" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
};
