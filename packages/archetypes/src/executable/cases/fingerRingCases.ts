import { AutoMovieArchetypeFingerRing } from "../../models/props/equipment/AutoMovieArchetypeFingerRing";
import type { IArchetypeCase } from "./IArchetypeCase";
import { wornReachPromise } from "./internal/wornReachPromise";

/** What turning the finger ring promises. */
export const fingerRingCases: Readonly<Record<string, IArchetypeCase>> = {
  "fingerRing-spun": {
    create: () => AutoMovieArchetypeFingerRing.create({ location: { file: "src/executable/cases/fingerRingCases.ts", line: 8, column: 19 }, circumference: 0.058, wire: 0.002, mass: 0.005 }),
    state: { spin: 360 },
    promises: [wornReachPromise("spin", 360)],
  },
  "fingerRing-spun-past-a-turn": {
    create: () => AutoMovieArchetypeFingerRing.create({ location: { file: "src/executable/cases/fingerRingCases.ts", line: 13, column: 19 }, circumference: 0.058, wire: 0.002, mass: 0.005 }),
    state: { spin: 400 },
    refused: true,
  },
};
