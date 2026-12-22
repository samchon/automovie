import { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const R = AutoMovieArchetypeBarHospitality.REFERENCE;

/** What a bartender and a barista need of their tools. */
export const barHospitalityCases: Readonly<Record<string, IArchetypeCase>> = {
  "bar-hospitality-shaker-open": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 12, column: 19 }, kind: "cocktailShaker", ...R.cocktailShaker }, 1),
    state: { cap: 0.055 },
    promises: [reachesPromise("cap", 0.055)],
  },
  "bar-hospitality-espresso": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 17, column: 19 }, kind: "espressoMachine", ...R.espressoMachine }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "bar-hospitality-espresso-locked": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 21, column: 19 }, kind: "espressoMachine", ...R.espressoMachine }, 1),
    state: { portafilter: 45, steamWand: 90, brewButton: R.espressoMachine.buttonTravel },
    promises: [reachesPromise("portafilter", 45), reachesPromise("steamWand", 90)],
  },
  "bar-hospitality-cap-shorter-than-neck": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 26, column: 19 }, kind: "cocktailShaker", ...R.cocktailShaker, capHeight: 0.01 }, 1),
    refused: true,
  },
};
