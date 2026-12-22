import { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { wornReachPromise } from "./internal/wornReachPromise";

/** What the necktie and bow tie promise. */
export const necktieCases: Readonly<Record<string, IArchetypeCase>> = {
  "necktie-tied": {
    create: () => AutoMovieArchetypeNecktie.create({ location: { file: "src/executable/cases/necktieCases.ts", line: 10, column: 19 }, kind: "necktie", ...AutoMovieArchetypeNecktie.REFERENCE.necktie }, 1),
    promises: [RESTING_PROMISE, spanPromise("y", "length", ["wideBlade", "knot"])],
  },
  "necktie-loosened": {
    create: () => AutoMovieArchetypeNecktie.create({ location: { file: "src/executable/cases/necktieCases.ts", line: 14, column: 19 }, kind: "necktie", ...AutoMovieArchetypeNecktie.REFERENCE.necktie }, 1),
    state: { knotDrop: 0.08 },
    promises: [wornReachPromise("knotDrop", 0.08)],
  },
  "necktie-bowtie": {
    create: () => AutoMovieArchetypeNecktie.create({ location: { file: "src/executable/cases/necktieCases.ts", line: 19, column: 19 }, kind: "bowtie", ...AutoMovieArchetypeNecktie.REFERENCE.bowtie }, 1),
    promises: [RESTING_PROMISE, spanPromise("x", "wingSpan", ["leftWing", "rightWing"])],
  },
  "necktie-drop-past-its-stop": {
    create: () => AutoMovieArchetypeNecktie.create({ location: { file: "src/executable/cases/necktieCases.ts", line: 23, column: 19 }, kind: "necktie", ...AutoMovieArchetypeNecktie.REFERENCE.necktie }, 1),
    state: { knotDrop: 0.1 },
    refused: true,
  },
};
