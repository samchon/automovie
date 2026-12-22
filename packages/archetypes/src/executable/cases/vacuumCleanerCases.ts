import { AutoMovieArchetypeVacuumCleaner } from "../../models/props/household/AutoMovieArchetypeVacuumCleaner";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const R = AutoMovieArchetypeVacuumCleaner.REFERENCE;

/** What a cleaner needs of an upright vacuum. */
export const vacuumCleanerCases: Readonly<Record<string, IArchetypeCase>> = {
  "vacuum-cleaner-parked": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 12, column: 19 }, ...R }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "vacuum-cleaner-leaning-and-triggered": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 16, column: 19 }, ...R }, 1),
    state: { neckHinge: 70, powerTrigger: R.triggerTravel, wheelSpin: 360 },
    promises: [reachesPromise("neckHinge", 70), reachesPromise("wheelSpin", 360)],
  },
  "vacuum-cleaner-loop-too-short": {
    create: () => AutoMovieArchetypeVacuumCleaner.create({ location: { file: "src/executable/cases/vacuumCleanerCases.ts", line: 21, column: 19 }, ...R, handleReach: 0.1 }, 1),
    refused: true,
  },
};
