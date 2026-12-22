import { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeGamepad.create;
const pad = AutoMovieArchetypeGamepad.REFERENCE;
const file = "src/executable/cases/gamepadCases.ts";

/** What two hands need of the game controller. */
export const gamepadCases: Readonly<Record<string, IArchetypeCase>> = {
  "gamepad-rest": {
    create: () => create({ location: { file, line: 15, column: 19 }, ...pad }, 1),
    promises: [RESTING_PROMISE, facingPromise("dPad", "y", 0), facingPromise("leftTrigger", "z", 0), facingPromise("rightTrigger", "z", 0)],
  },
  "gamepad-left-stick-pushed": {
    create: () => create({ location: { file, line: 19, column: 19 }, ...pad }, 1),
    state: travelEndState("leftStickPitch"),
    promises: [travelPromise("leftStickPitch")],
  },
  "gamepad-right-stick-rolled-back": {
    create: () => create({ location: { file, line: 24, column: 19 }, ...pad }, 1),
    state: travelEndState("rightStickRoll", "reverse"),
    promises: [travelPromise("rightStickRoll", "reverse")],
  },
  "gamepad-right-trigger-pulled": {
    create: () => create({ location: { file, line: 29, column: 19 }, ...pad }, 1),
    state: travelEndState("rightTrigger"),
    promises: [travelPromise("rightTrigger")],
  },
  "gamepad-sticks-wider-than-body": {
    create: () => create({ location: { file, line: 34, column: 19 }, ...pad, stickSpread: 0.2 }, 1),
    refused: true,
  },
};
