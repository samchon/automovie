import { AutoMovieArchetypeHairTie } from "../../models/props/equipment/AutoMovieArchetypeHairTie";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { wornReachPromise } from "./internal/wornReachPromise";

/** What the elastic band and scrunchie promise. */
export const hairTieCases: Readonly<Record<string, IArchetypeCase>> = {
  "hairTie-elasticBand": {
    create: () => AutoMovieArchetypeHairTie.create({ location: { file: "src/executable/cases/hairTieCases.ts", line: 10, column: 19 }, kind: "elasticBand", ...AutoMovieArchetypeHairTie.REFERENCE }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "diameter")],
  },
  "hairTie-scrunchie": {
    create: () => AutoMovieArchetypeHairTie.create({ location: { file: "src/executable/cases/hairTieCases.ts", line: 14, column: 19 }, kind: "scrunchie", ...AutoMovieArchetypeHairTie.REFERENCE }, 1),
    promises: [spanPromise("z", "diameter")],
  },
  "hairTie-stretched": {
    create: () => AutoMovieArchetypeHairTie.create({ location: { file: "src/executable/cases/hairTieCases.ts", line: 18, column: 19 }, kind: "elasticBand", ...AutoMovieArchetypeHairTie.REFERENCE }, 1),
    state: { stretch: 0.02 },
    promises: [wornReachPromise("stretch", 0.02)],
  },
  "hairTie-stretched-past-its-stop": {
    create: () => AutoMovieArchetypeHairTie.create({ location: { file: "src/executable/cases/hairTieCases.ts", line: 23, column: 19 }, kind: "elasticBand", ...AutoMovieArchetypeHairTie.REFERENCE }, 1),
    state: { stretch: 0.03 },
    refused: true,
  },
};
