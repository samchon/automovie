import { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { wornReachPromise } from "./internal/wornReachPromise";

/** What the earbuds and their charging case promise. */
export const earbudsCases: Readonly<Record<string, IArchetypeCase>> = {
  "earbuds-left": {
    create: () => AutoMovieArchetypeEarbuds.create({ location: { file: "src/executable/cases/earbudsCases.ts", line: 10, column: 19 }, kind: "earbud", side: "left", ...AutoMovieArchetypeEarbuds.REFERENCE.earbud }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "stemLength", ["stem"])],
  },
  "earbuds-right": {
    create: () => AutoMovieArchetypeEarbuds.create({ location: { file: "src/executable/cases/earbudsCases.ts", line: 14, column: 19 }, kind: "earbud", side: "right", ...AutoMovieArchetypeEarbuds.REFERENCE.earbud }, 1),
    promises: [spanPromise("y", "headDiameter", ["head"])],
  },
  "earbuds-chargingCase": {
    create: () => AutoMovieArchetypeEarbuds.create({ location: { file: "src/executable/cases/earbudsCases.ts", line: 18, column: 19 }, kind: "chargingCase", ...AutoMovieArchetypeEarbuds.REFERENCE.chargingCase }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "caseHeight")],
  },
  "earbuds-chargingCase-open": {
    create: () => AutoMovieArchetypeEarbuds.create({ location: { file: "src/executable/cases/earbudsCases.ts", line: 22, column: 19 }, kind: "chargingCase", ...AutoMovieArchetypeEarbuds.REFERENCE.chargingCase }, 1),
    state: { lid: 105 },
    promises: [wornReachPromise("lid", 105)],
  },
  "earbuds-chargingCase-lid-past-its-stop": {
    create: () => AutoMovieArchetypeEarbuds.create({ location: { file: "src/executable/cases/earbudsCases.ts", line: 27, column: 19 }, kind: "chargingCase", ...AutoMovieArchetypeEarbuds.REFERENCE.chargingCase }, 1),
    state: { lid: 120 },
    refused: true,
  },
};
