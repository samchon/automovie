import { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const R = AutoMovieArchetypeBeverageSingleUse.REFERENCE;

/** What a drinker needs of a takeaway cup and a can. */
export const beverageSingleUseCases: Readonly<Record<string, IArchetypeCase>> = {
  "beverage-single-use-cup-resting": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 12, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, straw: { length: 0.2, diameter: 0.006 } }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "beverage-single-use-can-tab-lifted": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 16, column: 19 }, kind: "beverageCan", ...R.beverageCan }, 1),
    state: { pullTab: 35 },
    promises: [reachesPromise("pullTab", 35)],
  },
  "beverage-single-use-can-neck-wider-than-body": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 21, column: 19 }, kind: "beverageCan", ...R.beverageCan, neckDiameter: 0.1 }, 1),
    refused: true,
  },
};
