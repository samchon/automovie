import { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeDrumKit.create;
const layout = AutoMovieArchetypeDrumKit.REFERENCE;
const file = "src/executable/cases/drumKitCases.ts";

/** What a drummer needs of the kit. */
export const drumKitCases: Readonly<Record<string, IArchetypeCase>> = {
  "drumKit-rest": {
    create: () => create({ location: { file, line: 15, column: 19 }, ...layout }, 1),
    promises: [RESTING_PROMISE, facingPromise("snare", "y", 0), facingPromise("bassDrum", "z", 180)],
  },
  "drumKit-kick": {
    create: () => create({ location: { file, line: 19, column: 19 }, ...layout }, 1),
    state: travelEndState("kickPedal"),
    promises: [travelPromise("kickPedal")],
  },
  "drumKit-snare-below-floor": {
    create: () => create({ location: { file, line: 24, column: 19 }, ...layout, snareHeight: 0.1 }, 1),
    refused: true,
  },
};
