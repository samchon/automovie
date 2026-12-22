import { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

/** What the sock and belt promise. */
export const accessoryWearableCases: Readonly<Record<string, IArchetypeCase>> = {
  "accessoryWearable-sock": {
    create: () => AutoMovieArchetypeAccessoryWearable.create({ location: { file: "src/executable/cases/accessoryWearableCases.ts", line: 9, column: 19 }, kind: "sock", ...AutoMovieArchetypeAccessoryWearable.REFERENCE.sock }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "legLength", ["leg"])],
  },
  "accessoryWearable-sock-foot": {
    create: () => AutoMovieArchetypeAccessoryWearable.create({ location: { file: "src/executable/cases/accessoryWearableCases.ts", line: 13, column: 19 }, kind: "sock", ...AutoMovieArchetypeAccessoryWearable.REFERENCE.sock }, 1),
    promises: [spanPromise("z", "footLength", ["foot"])],
  },
  "accessoryWearable-belt": {
    create: () => AutoMovieArchetypeAccessoryWearable.create({ location: { file: "src/executable/cases/accessoryWearableCases.ts", line: 17, column: 19 }, kind: "belt", ...AutoMovieArchetypeAccessoryWearable.REFERENCE.belt }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "length", ["strap", "tongue"])],
  },
  "accessoryWearable-without-mass": {
    create: () => AutoMovieArchetypeAccessoryWearable.create({ location: { file: "src/executable/cases/accessoryWearableCases.ts", line: 21, column: 19 }, kind: "belt", ...AutoMovieArchetypeAccessoryWearable.REFERENCE.belt, mass: 0 }, 1),
    refused: true,
  },
};
