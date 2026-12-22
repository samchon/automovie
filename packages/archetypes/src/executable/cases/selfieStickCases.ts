import { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import type { IArchetypeCase } from "./IArchetypeCase";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeSelfieStick.create;
const stick = AutoMovieArchetypeSelfieStick.REFERENCE;
const file = "src/executable/cases/selfieStickCases.ts";

/** What a hand and a phone need of the selfie stick. */
export const selfieStickCases: Readonly<Record<string, IArchetypeCase>> = {
  "selfieStick-rest": {
    create: () => create({ location: { file, line: 14, column: 19 }, ...stick }, 1),
    promises: [facingPromise("grip", "z", 0), facingPromise("phoneMount", "y", 0), facingPromise("wristStrap", "y", 180)],
  },
  "selfieStick-extended": {
    create: () => create({ location: { file, line: 18, column: 19 }, ...stick }, 1),
    state: travelEndState("extension"),
    promises: [travelPromise("extension")],
  },
  "selfieStick-clamp-tipped": {
    create: () => create({ location: { file, line: 23, column: 19 }, ...stick }, 1),
    state: travelEndState("clampPitch", "reverse"),
    promises: [travelPromise("clampPitch", "reverse")],
  },
  "selfieStick-shutter-pressed": {
    create: () => create({ location: { file, line: 28, column: 19 }, ...stick }, 1),
    state: travelEndState("shutterButton"),
    promises: [travelPromise("shutterButton")],
  },
  "selfieStick-extension-past-handle": {
    create: () => create({ location: { file, line: 33, column: 19 }, ...stick, extension: 0.5 }, 1),
    refused: true,
  },
};
