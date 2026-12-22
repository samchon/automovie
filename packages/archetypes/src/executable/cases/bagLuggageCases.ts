import { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import type { IArchetypeCase } from "./IArchetypeCase";
import { CONTAINER_INPUTS } from "./internal/CONTAINER_INPUTS";
import { reachesPromise } from "./internal/reachesPromise";

const WHEELS = { diameter: 0.06, width: 0.04 };
const ZIP = { pullLength: 0.03 };

/** What a traveller needs of a fitted suitcase and a worn backpack. */
export const bagLuggageCases: Readonly<Record<string, IArchetypeCase>> = {
  "bag-luggage-suitcase-fitted": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 12, column: 19 }, ...CONTAINER_INPUTS.bag.suitcase, model: "lufthansa", hoist: true, wheels: WHEELS, zip: ZIP }),
    state: { wheelSpinLeft: 360, wheelSpinRight: 360, zipSlide: 0.3 },
    promises: [reachesPromise("wheelSpinLeft", 360), reachesPromise("zipSlide", 0.3)],
  },
  "bag-luggage-backpack-worn": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 17, column: 19 }, ...CONTAINER_INPUTS.bag.backpack, wear: true }),
    promises: [{ name: "the back faces the wearer", read: { type: "angle", from: { site: "wearBack", axis: "y" }, to: "z" }, equals: 180, within: 1e-6 }],
  },
  "bag-luggage-wheels-wider-than-case": {
    create: () => AutoMovieArchetypeBag.create({ location: { file: "src/executable/cases/bagLuggageCases.ts", line: 21, column: 19 }, ...CONTAINER_INPUTS.bag.suitcase, model: "lufthansa", wheels: { diameter: 0.06, width: 0.2 } }),
    refused: true,
  },
};
