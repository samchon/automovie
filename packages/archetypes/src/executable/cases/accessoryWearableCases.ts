import { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const FILE = "src/executable/cases/accessoryWearableCases.ts";
const REFERENCE = AutoMovieArchetypeAccessoryWearable.REFERENCE;

const belt = (changes: { buckleWidth?: number } = {}) =>
  AutoMovieArchetypeAccessoryWearable.create({
    location: { file: FILE, line: 12, column: 3 },
    kind: "belt",
    ...REFERENCE.belt,
    ...changes,
  });

/** What the open and the fastened belt promise. */
export const accessoryWearableCases: Readonly<Record<string, IArchetypeCase>> = {
  "accessoryWearable-belt": {
    create: () => belt(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "length"),
      spanPromise("z", "width", ["strap"]),
      spanPromise("z", "buckleWidth", ["buckle"]),
      facingPromise("tongueTip", "x", 180),
    ],
  },
  "accessoryWearable-fastenedBelt": {
    create: () =>
      AutoMovieArchetypeAccessoryWearable.create({
        location: { file: FILE, line: 34, column: 7 },
        kind: "fastenedBelt",
        ...REFERENCE.fastenedBelt,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "buckleWidth", ["buckle"]),
      {
        name: "the strap leaves its breadth free inside",
        read: { type: "extent", along: "x", parts: ["strap"] },
        equals: {
          read: { type: "dimension", id: "breadth" },
          plus: { read: { type: "dimension", id: "thickness" }, times: 2 },
        },
      },
      {
        name: "the tongue runs on past the buckle and the keeper",
        read: {
          type: "crossings",
          from: { at: { x: 0.08, y: 0.025 } },
          to: { at: { x: 0.08, y: 0.025, z: 0.2 } },
          parts: ["tongue"],
        },
        least: 1,
      },
      facingPromise("waistWear", "y", 0),
    ],
  },
  "accessoryWearable-belt-wider-than-its-buckle": {
    create: () => belt({ buckleWidth: 0.03 }),
    refused: true,
  },
};
