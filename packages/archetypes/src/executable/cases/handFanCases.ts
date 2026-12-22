import { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { wornReachPromise } from "./internal/wornReachPromise";

/** What the folding and paddle fans promise. */
export const handFanCases: Readonly<Record<string, IArchetypeCase>> = {
  "handFan-folding": {
    create: () => AutoMovieArchetypeHandFan.create({ location: { file: "src/executable/cases/handFanCases.ts", line: 10, column: 19 }, kind: "folding", ...AutoMovieArchetypeHandFan.REFERENCE.folding }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "radius", ["rib0"])],
  },
  "handFan-folding-spread": {
    create: () => AutoMovieArchetypeHandFan.create({ location: { file: "src/executable/cases/handFanCases.ts", line: 14, column: 19 }, kind: "folding", ...AutoMovieArchetypeHandFan.REFERENCE.folding }, 1),
    state: { spread: 150 },
    promises: [wornReachPromise("spread", 150)],
  },
  "handFan-paddle": {
    create: () => AutoMovieArchetypeHandFan.create({ location: { file: "src/executable/cases/handFanCases.ts", line: 19, column: 19 }, kind: "paddle", ...AutoMovieArchetypeHandFan.REFERENCE.paddle }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "handleLength", ["handle"])],
  },
  "handFan-folding-spread-past-its-stop": {
    create: () => AutoMovieArchetypeHandFan.create({ location: { file: "src/executable/cases/handFanCases.ts", line: 23, column: 19 }, kind: "folding", ...AutoMovieArchetypeHandFan.REFERENCE.folding }, 1),
    state: { spread: 170 },
    refused: true,
  },
};
