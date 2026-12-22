import { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const CARTON = { width: 0.43, height: 0.33, depth: 0.36, mass: 0.6 };
const FLAPS = { board: 0.004, minorReach: 0.17 };

/** What a packer needs of a carton whose top flaps open. */
export const boxFlapsCases: Readonly<Record<string, IArchetypeCase>> = {
  "box-flaps-shut": {
    create: () => AutoMovieArchetypeBox.create({ location: { file: "src/executable/cases/boxFlapsCases.ts", line: 12, column: 19 }, ...CARTON, flaps: FLAPS }, 1),
    promises: [RESTING_PROMISE],
  },
  "box-flaps-open": {
    create: () => AutoMovieArchetypeBox.create({ location: { file: "src/executable/cases/boxFlapsCases.ts", line: 16, column: 19 }, ...CARTON, flaps: FLAPS }, 1),
    state: { flapFront: 180, flapBack: 180, flapLeft: 180, flapRight: 180 },
    promises: [reachesPromise("flapFront", 180), reachesPromise("flapLeft", 180)],
  },
  "box-flaps-reach-past-half-width": {
    create: () => AutoMovieArchetypeBox.create({ location: { file: "src/executable/cases/boxFlapsCases.ts", line: 21, column: 19 }, ...CARTON, flaps: { board: 0.004, minorReach: 0.3 } }, 1),
    refused: true,
  },
};
