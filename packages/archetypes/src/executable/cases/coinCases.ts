import { AutoMovieArchetypeCoin } from "../../models/props/equipment/AutoMovieArchetypeCoin";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const create = AutoMovieArchetypeCoin.create;
const coin = AutoMovieArchetypeCoin.REFERENCE;
const file = "src/executable/cases/coinCases.ts";

/** What a thumb and a table need of the coin. */
export const coinCases: Readonly<Record<string, IArchetypeCase>> = {
  "coin-rest": {
    create: () => create({ location: { file, line: 14, column: 19 }, ...coin }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "diameter"), spanPromise("y", "thickness"), facingPromise("faceObverse", "y", 0), facingPromise("faceReverse", "y", 180)],
  },
  "coin-no-mass": {
    create: () => create({ location: { file, line: 18, column: 19 }, ...coin, mass: 0 }, 1),
    refused: true,
  },
};
