import { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeDjDeck.create;
const layout = AutoMovieArchetypeDjDeck.REFERENCE;
const file = "src/executable/cases/djDeckCases.ts";

/** What a DJ needs of the console. */
export const djDeckCases: Readonly<Record<string, IArchetypeCase>> = {
  "djDeck-rest": {
    create: () => create({ location: { file, line: 14, column: 19 }, ...layout }, 1),
    promises: [RESTING_PROMISE],
  },
  "djDeck-crossfader": {
    create: () => create({ location: { file, line: 18, column: 19 }, ...layout }, 1),
    state: travelEndState("crossfader", "reverse"),
    promises: [travelPromise("crossfader", "reverse")],
  },
  "djDeck-cue": {
    create: () => create({ location: { file, line: 23, column: 19 }, ...layout }, 1),
    state: travelEndState("cueLeft"),
    promises: [travelPromise("cueLeft")],
  },
  "djDeck-crowded": {
    create: () => create({ location: { file, line: 28, column: 19 }, ...layout, platterDiameter: 0.6 }, 1),
    refused: true,
  },
};
