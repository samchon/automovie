import { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const R = AutoMovieArchetypeWateringCan.REFERENCE;

/** What a gardener needs of a watering can. */
export const wateringCanCases: Readonly<Record<string, IArchetypeCase>> = {
  "watering-can-resting": {
    create: () => AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 11, column: 19 }, ...R }, 1),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "watering-can-rear-handle-too-short": {
    create: () => AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 15, column: 19 }, ...R, rearHandleTop: 0.1 }, 1),
    refused: true,
  },
};
