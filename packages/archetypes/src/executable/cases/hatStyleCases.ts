import { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

/** What the brimmed hat, baseball cap and beanie promise. */
export const hatStyleCases: Readonly<Record<string, IArchetypeCase>> = {
  "hat-brimHat": {
    create: () => AutoMovieArchetypeHat.create({ location: { file: "src/executable/cases/hatStyleCases.ts", line: 9, column: 19 }, width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14 }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "height")],
  },
  "hat-baseballCap": {
    create: () => AutoMovieArchetypeHat.create({ location: { file: "src/executable/cases/hatStyleCases.ts", line: 13, column: 19 }, style: "baseballCap", depth: 0.176, height: 0.11, thickness: 0.003, visorLength: 0.07, mass: 0.09 }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "height", ["crown"])],
  },
  "hat-beanie": {
    create: () => AutoMovieArchetypeHat.create({ location: { file: "src/executable/cases/hatStyleCases.ts", line: 17, column: 19 }, style: "beanie", depth: 0.176, height: 0.19, thickness: 0.005, cuffHeight: 0.05, mass: 0.08 }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "cuffHeight", ["cuff"])],
  },
  "hat-beanie-cuff-as-tall-as-the-hat": {
    create: () => AutoMovieArchetypeHat.create({ location: { file: "src/executable/cases/hatStyleCases.ts", line: 21, column: 19 }, style: "beanie", depth: 0.176, height: 0.05, thickness: 0.005, cuffHeight: 0.05, mass: 0.08 }, 1),
    refused: true,
  },
};
