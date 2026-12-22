import { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { wornReachPromise } from "./internal/wornReachPromise";

/** What a watch with a closed strap or a winding crown promises. */
export const watchStyleCases: Readonly<Record<string, IArchetypeCase>> = {
  "watch-worn": {
    create: () => AutoMovieArchetypeWatch.create({ location: { file: "src/executable/cases/watchStyleCases.ts", line: 10, column: 19 }, wristDiameter: 0.055, thickness: 0.002, strapWidth: 0.018 }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "strapWidth", ["strap"])],
  },
  "watch-crown-turned": {
    create: () => AutoMovieArchetypeWatch.create({ location: { file: "src/executable/cases/watchStyleCases.ts", line: 14, column: 19 }, depth: 0.22, thickness: 0.002, strapWidth: 0.018, crownDiameter: 0.004 }, 1),
    state: { crown: 360 },
    promises: [wornReachPromise("crown", 360)],
  },
  "watch-crown-taller-than-the-case": {
    create: () => AutoMovieArchetypeWatch.create({ location: { file: "src/executable/cases/watchStyleCases.ts", line: 19, column: 19 }, depth: 0.22, thickness: 0.002, strapWidth: 0.018, crownDiameter: 0.02 }, 1),
    refused: true,
  },
};
