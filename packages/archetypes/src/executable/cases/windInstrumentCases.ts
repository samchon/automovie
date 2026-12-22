import { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeWindInstrument.create;
const layout = AutoMovieArchetypeWindInstrument.REFERENCE;
const file = "src/executable/cases/windInstrumentCases.ts";

/** What a player needs of the wind instruments. */
export const windInstrumentCases: Readonly<Record<string, IArchetypeCase>> = {
  "windInstrument-flute": {
    create: () => create({ location: { file, line: 15, column: 19 }, kind: "flute", ...layout.flute }, 1),
    promises: [RESTING_PROMISE, facingPromise("embouchure", "y", 0)],
  },
  "windInstrument-saxophone": {
    create: () => create({ location: { file, line: 19, column: 19 }, kind: "saxophone", ...layout.saxophone }, 1),
    promises: [RESTING_PROMISE, facingPromise("mouthpiece", "z", 180), facingPromise("bell", "y", 0)],
  },
  "windInstrument-trumpet": {
    create: () => create({ location: { file, line: 23, column: 19 }, kind: "trumpet", ...layout.trumpet }, 1),
    promises: [RESTING_PROMISE, facingPromise("mouthpiece", "z", 180)],
  },
  "windInstrument-trumpet-valve": {
    create: () => create({ location: { file, line: 27, column: 19 }, kind: "trumpet", ...layout.trumpet }, 1),
    state: travelEndState("valve2"),
    promises: [travelPromise("valve2")],
  },
  "windInstrument-valves-overlap": {
    create: () => create({ location: { file, line: 32, column: 19 }, kind: "trumpet", ...layout.trumpet, valveSpacing: 0.01 }, 1),
    refused: true,
  },
};
