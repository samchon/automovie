import { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

/** What the woven scarf promises. */
export const scarfCases: Readonly<Record<string, IArchetypeCase>> = {
  "scarf-flat": {
    create: () => AutoMovieArchetypeScarf.create({ location: { file: "src/executable/cases/scarfCases.ts", line: 9, column: 19 }, ...AutoMovieArchetypeScarf.REFERENCE }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "length", ["strip"])],
  },
  "scarf-width": {
    create: () => AutoMovieArchetypeScarf.create({ location: { file: "src/executable/cases/scarfCases.ts", line: 13, column: 19 }, ...AutoMovieArchetypeScarf.REFERENCE }, 1),
    promises: [spanPromise("z", "width", ["strip"])],
  },
  "scarf-wider-than-long": {
    create: () => AutoMovieArchetypeScarf.create({ location: { file: "src/executable/cases/scarfCases.ts", line: 17, column: 19 }, ...AutoMovieArchetypeScarf.REFERENCE, width: 1.2 }, 1),
    refused: true,
  },
};
