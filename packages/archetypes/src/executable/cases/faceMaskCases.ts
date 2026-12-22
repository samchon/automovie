import { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

/** What the face masks promise. */
export const faceMaskCases: Readonly<Record<string, IArchetypeCase>> = {
  "faceMask-pleatedSurgical": {
    create: () => AutoMovieArchetypeFaceMask.create({ location: { file: "src/executable/cases/faceMaskCases.ts", line: 9, column: 19 }, kind: "pleatedSurgical", ...AutoMovieArchetypeFaceMask.REFERENCE }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "width", ["shell"])],
  },
  "faceMask-cloth": {
    create: () => AutoMovieArchetypeFaceMask.create({ location: { file: "src/executable/cases/faceMaskCases.ts", line: 13, column: 19 }, kind: "cloth", ...AutoMovieArchetypeFaceMask.REFERENCE }, 1),
    promises: [spanPromise("y", "height", ["shell"])],
  },
  "faceMask-respirator": {
    create: () => AutoMovieArchetypeFaceMask.create({ location: { file: "src/executable/cases/faceMaskCases.ts", line: 17, column: 19 }, kind: "respirator", ...AutoMovieArchetypeFaceMask.REFERENCE }, 1),
    promises: [spanPromise("z", "depth", ["shell"])],
  },
  "faceMask-without-mass": {
    create: () => AutoMovieArchetypeFaceMask.create({ location: { file: "src/executable/cases/faceMaskCases.ts", line: 21, column: 19 }, kind: "cloth", ...AutoMovieArchetypeFaceMask.REFERENCE, mass: 0 }, 1),
    refused: true,
  },
};
