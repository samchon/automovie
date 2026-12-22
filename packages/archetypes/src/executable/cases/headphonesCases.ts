import { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { wornReachPromise } from "./internal/wornReachPromise";

/** What the over-ear and on-ear headphones promise. */
export const headphonesCases: Readonly<Record<string, IArchetypeCase>> = {
  "headphones-overEar": {
    create: () => AutoMovieArchetypeHeadphones.create({ location: { file: "src/executable/cases/headphonesCases.ts", line: 10, column: 19 }, kind: "overEar", ...AutoMovieArchetypeHeadphones.REFERENCE }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "width")],
  },
  "headphones-onEar": {
    create: () => AutoMovieArchetypeHeadphones.create({ location: { file: "src/executable/cases/headphonesCases.ts", line: 14, column: 19 }, kind: "onEar", ...AutoMovieArchetypeHeadphones.REFERENCE }, 1),
    promises: [spanPromise("y", "cupDiameter", ["cupLeft", "cupRight"])],
  },
  "headphones-stretched": {
    create: () => AutoMovieArchetypeHeadphones.create({ location: { file: "src/executable/cases/headphonesCases.ts", line: 18, column: 19 }, kind: "overEar", ...AutoMovieArchetypeHeadphones.REFERENCE }, 1),
    state: { headbandStretch: 0.02 },
    promises: [wornReachPromise("headbandStretch", 0.02)],
  },
  "headphones-swivelled": {
    create: () => AutoMovieArchetypeHeadphones.create({ location: { file: "src/executable/cases/headphonesCases.ts", line: 23, column: 19 }, kind: "overEar", ...AutoMovieArchetypeHeadphones.REFERENCE }, 1),
    state: { cupSwivel: 90 },
    promises: [wornReachPromise("cupSwivel", 90)],
  },
  "headphones-swivel-past-its-stop": {
    create: () => AutoMovieArchetypeHeadphones.create({ location: { file: "src/executable/cases/headphonesCases.ts", line: 28, column: 19 }, kind: "overEar", ...AutoMovieArchetypeHeadphones.REFERENCE }, 1),
    state: { cupSwivel: 100 },
    refused: true,
  },
};
