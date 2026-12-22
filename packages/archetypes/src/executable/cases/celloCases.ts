import { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";

const create = AutoMovieArchetypeCello.create;
const layout = AutoMovieArchetypeCello.REFERENCE;
const file = "src/executable/cases/celloCases.ts";

/** What a cellist needs of the cello and bow. */
export const celloCases: Readonly<Record<string, IArchetypeCase>> = {
  "cello-rest": {
    create: () => create({ location: { file, line: 13, column: 19 }, kind: "cello", ...layout.cello }, 1),
    promises: [RESTING_PROMISE, facingPromise("endpin", "y", 180), facingPromise("fingerboard", "z", 0), facingPromise("upperBoutLeft", "x", 0)],
  },
  "cello-bow": {
    create: () => create({ location: { file, line: 17, column: 19 }, kind: "bow", ...layout.bow }, 1),
    promises: [RESTING_PROMISE, facingPromise("hair", "y", 180)],
  },
  "cello-waist-too-wide": {
    create: () => create({ location: { file, line: 21, column: 19 }, kind: "cello", ...layout.cello, waist: 0.4 }, 1),
    refused: true,
  },
};
