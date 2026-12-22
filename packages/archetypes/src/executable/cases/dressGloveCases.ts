import { AutoMovieArchetypeDressGlove } from "../../models/props/equipment/AutoMovieArchetypeDressGlove";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

/** What the leather, knit and medical gloves promise. */
export const dressGloveCases: Readonly<Record<string, IArchetypeCase>> = {
  "dressGlove-leather-left": {
    create: () => AutoMovieArchetypeDressGlove.create({ location: { file: "src/executable/cases/dressGloveCases.ts", line: 9, column: 19 }, kind: "leather", side: "left", ...AutoMovieArchetypeDressGlove.REFERENCE }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "cuffLength", ["cuff"])],
  },
  "dressGlove-knit-right": {
    create: () => AutoMovieArchetypeDressGlove.create({ location: { file: "src/executable/cases/dressGloveCases.ts", line: 13, column: 19 }, kind: "knit", side: "right", ...AutoMovieArchetypeDressGlove.REFERENCE }, 1),
    promises: [spanPromise("x", "palmWidth", ["palm"])],
  },
  "dressGlove-medical-left": {
    create: () => AutoMovieArchetypeDressGlove.create({ location: { file: "src/executable/cases/dressGloveCases.ts", line: 17, column: 19 }, kind: "medical", side: "left", ...AutoMovieArchetypeDressGlove.REFERENCE }, 1),
    promises: [RESTING_PROMISE],
  },
  "dressGlove-without-mass": {
    create: () => AutoMovieArchetypeDressGlove.create({ location: { file: "src/executable/cases/dressGloveCases.ts", line: 21, column: 19 }, kind: "knit", side: "left", ...AutoMovieArchetypeDressGlove.REFERENCE, mass: 0 }, 1),
    refused: true,
  },
};
