import { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeWalker.create;
const layout = AutoMovieArchetypeWalker.ROLLATOR_REFERENCE;
const file = "src/executable/cases/rollatorCases.ts";

/** What hands and a sitter need of the rollator. */
export const rollatorCases: Readonly<Record<string, IArchetypeCase>> = {
  "walker-rollator": {
    create: () => create({ location: { file, line: 15, column: 19 }, variant: "rollator", ...layout }, 1),
    promises: [RESTING_PROMISE, facingPromise("seat", "y", 0), facingPromise("leftGrip", "y", 0)],
  },
  "walker-rollator-braked": {
    create: () => create({ location: { file, line: 19, column: 19 }, variant: "rollator", ...layout }, 1),
    state: travelEndState("leftBrakeLever"),
    promises: [travelPromise("leftBrakeLever")],
  },
  "walker-rollator-seat-folded": {
    create: () => create({ location: { file, line: 24, column: 19 }, variant: "rollator", ...layout }, 1),
    state: travelEndState("seatFold"),
    promises: [travelPromise("seatFold")],
  },
  "walker-rollator-low-grips": {
    create: () => create({ location: { file, line: 29, column: 19 }, variant: "rollator", ...layout, height: 0.57 }, 1),
    refused: true,
  },
};
