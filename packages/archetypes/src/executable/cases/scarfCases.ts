import { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeScarf.REFERENCE;

const scarf = (changes: { width?: number } = {}) =>
  AutoMovieArchetypeScarf.create({
    location: {
      file: "src/executable/cases/scarfCases.ts",
      line: 10,
      column: 3,
    },
    ...REFERENCE,
    ...changes,
  });

/** What the woven scarf promises. */
export const scarfCases: Readonly<Record<string, IArchetypeCase>> = {
  "scarf-flat": {
    create: () => scarf(),
    promises: [
      RESTING_PROMISE,
      spanPromise("z", "length", ["panel"]),
      spanPromise("x", "width", ["panel"]),
      {
        name: "the cloth weighs its area",
        read: { type: "mass" },
        equals: REFERENCE.length * REFERENCE.width * REFERENCE.arealMass,
      },
      facingPromise("wear", "y", 180),
      facingPromise("leftTail", "z", 0),
      facingPromise("rightTail", "z", 180),
    ],
  },
  "scarf-wider-than-long": {
    create: () => scarf({ width: 1.2 }),
    refused: true,
  },
};
