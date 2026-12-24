import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import type { IArchetypeCase } from "./IArchetypeCase";
import { partReaches } from "./internal/partReaches";
import { faultyCases } from "./internal/faultyCases";

const PITCH: number = AutoMovieArchetypeStartingGate.REFERENCE.pitch!;

/** The horse-racing starting gate: stalls, front leaves and rear doors. */
export const startingGateCases: Readonly<Record<string, IArchetypeCase>> = {
  "starting-gate-3-stalls": {
    create: () => AutoMovieArchetypeStartingGate.create({ location: { file: "src/executable/cases/startingGateCases.ts", line: 10, column: 19 },  ...SPORT_INPUTS.startingGate, stalls: 3 }, 8),
    promises: [
      {
        name: "the first and last stalls are two pitches apart",
        read: {
          type: "distance",
          from: { site: "stall0" },
          to: { site: "stall2" },
          along: "x",
        },
        equals: 2 * PITCH,
        within: 1e-9,
      },
      {
        name: "the middle stall is on the origin's line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "stall1" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "each stall lies behind the gate's front, half its depth",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "stall1" },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "depth" }, times: -0.5 },
        within: 1e-9,
      },
      {
        name: "each stall is as deep as the gate",
        read: { type: "size", site: "stall1", of: "depth" },
        equals: { read: { type: "dimension", id: "depth" } },
        within: 1e-9,
      },
      {
        name: "the gate weighs its complete authored mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-6,
      },
    ],
  },
  "starting-gate-doors-open-together": {
    create: () => AutoMovieArchetypeStartingGate.create({ location: { file: "src/executable/cases/startingGateCases.ts", line: 60, column: 19 },  ...SPORT_INPUTS.startingGate, stalls: 2 }, 8),
    state: { door0: 60 },
    promises: [
      {
        name: "every front leaf opens with the first",
        read: { type: "travel", joint: "door3" },
        equals: 60,
        within: 1e-9,
      },
      {
        name: "a rear door stays shut when the front leaves open",
        read: { type: "travel", joint: "rear0" },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  // Two narrower stalls: a leaf is 0.56 m wide between posts 0.08 m thick, and
  // turns about the face it opens to.
  "starting-gate-own-pitch": {
    create: () =>
      AutoMovieArchetypeStartingGate.create({
        location: { file: "src/executable/cases/startingGateCases.ts", line: 81, column: 38 },
        ...SPORT_INPUTS.startingGate,
        stalls: 2,
        pitch: 1.2,
        swing: 90,
      }),
    state: { door0: 90, rear1: 90 },
    promises: [
      {
        name: "the two stalls are the author's pitch apart",
        read: {
          type: "distance",
          from: { site: "stall0" },
          to: { site: "stall1" },
          along: "x",
        },
        equals: 1.2,
        within: 1e-9,
      },
      partReaches("leafLeft0", "x", "min", -1.16),
      partReaches("leafLeft0", "x", "max", -1.13),
      partReaches("leafLeft0", "z", "max", 0.575),
      partReaches("rear-leaf1", "x", "max", 1.16),
      partReaches("rear-leaf1", "z", "min", -2.6 - 0.015 - 1.12),
    ],
  },
  ...faultyCases(
    (changes: Partial<AutoMovieArchetypeStartingGate.IParams>) =>
      AutoMovieArchetypeStartingGate.create({
        location: { file: "src/executable/cases/startingGateCases.ts", line: 114, column: 38 },
        ...SPORT_INPUTS.startingGate,
        stalls: 2,
        ...changes,
      }),
    {
      "starting-gate-partition-in-the-beam": [{ doorHeight: 2.4 }, "into beam-front"],
      "starting-gate-door-past-its-neighbour": [{ swing: 200 }, "at most flat against its neighbour"],
    },
  ),
  "starting-gate-stalls-not-a-count": {
    create: () => AutoMovieArchetypeStartingGate.create({ location: { file: "src/executable/cases/startingGateCases.ts", line: 78, column: 19 },  ...SPORT_INPUTS.startingGate, stalls: 2.5 }, 1),
    faults: "A gate has stalls.",
  },
  "starting-gate-of-24-stalls": {
    create: () =>
      AutoMovieArchetypeStartingGate.create({ location: { file: "src/executable/cases/startingGateCases.ts", line: 83, column: 7 },  ...SPORT_INPUTS.startingGate, stalls: 24 }, 1),
    promises: [
      {
        name: "24 stalls stand a pitch apart",
        read: { type: "distance", from: { site: "stall0" }, to: { site: "stall23" }, along: "x" },
        equals: 23 * PITCH,
        within: 1e-9,
      },
    ],
  },
};
