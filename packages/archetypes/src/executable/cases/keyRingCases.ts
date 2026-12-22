import { AutoMovieArchetypeKeyRing } from "../../models/props/equipment/AutoMovieArchetypeKeyRing";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeKeyRing.create;
const ring = AutoMovieArchetypeKeyRing.REFERENCE;
const file = "src/executable/cases/keyRingCases.ts";

/** What a finger and a lock need of the key ring. */
export const keyRingCases: Readonly<Record<string, IArchetypeCase>> = {
  "keyRing-rest": {
    create: () => create({ location: { file, line: 15, column: 19 }, ...ring }, 1),
    promises: [RESTING_PROMISE, facingPromise("ringLoop", "z", 0), facingPromise("keyBlade", "y", 180)],
  },
  "keyRing-first-swung": {
    create: () => create({ location: { file, line: 19, column: 19 }, ...ring }, 1),
    state: travelEndState("key0"),
    promises: [travelPromise("key0")],
  },
  "keyRing-second-swung-back": {
    create: () => create({ location: { file, line: 24, column: 19 }, ...ring }, 1),
    state: travelEndState("key1", "reverse"),
    promises: [travelPromise("key1", "reverse")],
  },
  "keyRing-blade-shorter-than-bow": {
    create: () => create({ location: { file, line: 29, column: 19 }, ...ring, keyLength: 0.01 }, 1),
    refused: true,
  },
};
