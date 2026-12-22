import { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeAccessHardware.create;
const layout = AutoMovieArchetypeAccessHardware.REFERENCE;
const file = "src/executable/cases/accessHardwareCases.ts";

/** What a hand and a door need of the access hardware. */
export const accessHardwareCases: Readonly<Record<string, IArchetypeCase>> = {
  "accessHardware-key": {
    create: () => create({ location: { file, line: 15, column: 19 }, kind: "key", ...layout.key }, 1),
    promises: [RESTING_PROMISE, facingPromise("bladeTip", "x", 0)],
  },
  "accessHardware-keycard": {
    create: () => create({ location: { file, line: 19, column: 19 }, kind: "keycard", ...layout.keycard }, 1),
    promises: [RESTING_PROMISE, facingPromise("tapFace", "y", 0), facingPromise("pinch", "x", 180)],
  },
  "accessHardware-keypad": {
    create: () => create({ location: { file, line: 23, column: 19 }, kind: "accessKeypad", ...layout.accessKeypad }, 1),
    promises: [facingPromise("cardZone", "z", 0), facingPromise("mountPlane", "z", 180), facingPromise("keys5", "z", 0)],
  },
  "accessHardware-doorbell": {
    create: () => create({ location: { file, line: 27, column: 19 }, kind: "doorbell", ...layout.doorbell }, 1),
    promises: [facingPromise("button", "z", 0), facingPromise("mountPlane", "z", 180)],
  },
  "accessHardware-keypad-pressed": {
    create: () => create({ location: { file, line: 31, column: 19 }, kind: "accessKeypad", ...layout.accessKeypad }, 1),
    state: travelEndState("enterKey"),
    promises: [travelPromise("enterKey")],
  },
  "accessHardware-doorbell-pressed": {
    create: () => create({ location: { file, line: 36, column: 19 }, kind: "doorbell", ...layout.doorbell }, 1),
    state: travelEndState("button"),
    promises: [travelPromise("button")],
  },
  "accessHardware-card-size-on-key": {
    create: () => create({ location: { file, line: 41, column: 19 }, kind: "key", ...layout.key, cardWidth: 0.09 }, 1),
    refused: true,
  },
};
