import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import type { IArchetypeCase } from "./IArchetypeCase";

const PITCH: number = AutoMovieArchetypeStartingGate.PITCH;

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
  "starting-gate-stalls-not-a-count": {
    create: () => AutoMovieArchetypeStartingGate.create({ location: { file: "src/executable/cases/startingGateCases.ts", line: 78, column: 19 },  ...SPORT_INPUTS.startingGate, stalls: 2.5 }, 1),
    refused: "up to twenty stalls for racing gates",
  },
  "starting-gate-too-many-stalls": {
    create: () =>
      AutoMovieArchetypeStartingGate.create({ location: { file: "src/executable/cases/startingGateCases.ts", line: 83, column: 7 },  ...SPORT_INPUTS.startingGate, stalls: AutoMovieArchetypeStartingGate.MOST_STALLS + 1, }, 1),
    refused: "up to twenty stalls for racing gates",
  },
};
