import { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const R = AutoMovieArchetypeHairCare.REFERENCE;

/** What a head of hair needs of two brushes and a dryer. */
export const hairCareCases: Readonly<Record<string, IArchetypeCase>> = {
  "hair-care-paddle": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 11, column: 19 }, kind: "hairbrush", head: "paddle", ...R.paddle }, 1),
    promises: [MASS_PROMISE],
  },
  "hair-care-round": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 15, column: 19 }, kind: "hairbrush", head: "round", ...R.round }, 1),
    promises: [MASS_PROMISE],
  },
  "hair-care-dryer-switched-on": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 19, column: 19 }, kind: "hairdryer", ...R.hairdryer }, 1),
    state: { powerSwitch: R.hairdryer.switchTravel },
    promises: [reachesPromise("powerSwitch", R.hairdryer.switchTravel)],
  },
  "hair-care-nozzle-wider-than-housing": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 24, column: 19 }, kind: "hairdryer", ...R.hairdryer, nozzleDiameter: 0.5 }, 1),
    refused: true,
  },
};
