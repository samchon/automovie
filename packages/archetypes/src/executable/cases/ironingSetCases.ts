import { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { reachesPromise } from "./internal/reachesPromise";

const R = AutoMovieArchetypeIroningSet.REFERENCE;

/** What pressing needs of an iron and a board. */
export const ironingSetCases: Readonly<Record<string, IArchetypeCase>> = {
  "ironing-set-iron-resting": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 12, column: 19 }, kind: "clothesIron", ...R.clothesIron }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "ironing-set-iron-controls": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 16, column: 19 }, kind: "clothesIron", ...R.clothesIron }, 1),
    state: { steamButton: R.clothesIron.buttonTravel, dial: 270 },
    promises: [reachesPromise("dial", 270)],
  },
  "ironing-set-board": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 21, column: 19 }, kind: "ironingBoard", ...R.ironingBoard }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE, { name: "the top is at its height", read: { type: "distance", from: { at: {} }, to: { site: "boardTop" }, along: "y" }, equals: { read: { type: "dimension", id: "height" } } }],
  },
  "ironing-set-handle-too-low": {
    create: () => AutoMovieArchetypeIroningSet.create({ location: { file: "src/executable/cases/ironingSetCases.ts", line: 25, column: 19 }, kind: "clothesIron", ...R.clothesIron, handleHeight: 0.03 }, 1),
    refused: true,
  },
};
