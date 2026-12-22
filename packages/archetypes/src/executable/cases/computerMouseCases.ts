import { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeComputerMouse.create;
const mouse = AutoMovieArchetypeComputerMouse.REFERENCE.mouse;
const pad = AutoMovieArchetypeComputerMouse.REFERENCE.mousepad;
const file = "src/executable/cases/computerMouseCases.ts";

/** What a hand and a desk need of the mouse and its pad. */
export const computerMouseCases: Readonly<Record<string, IArchetypeCase>> = {
  "computerMouse-mouse": {
    create: () => create({ location: { file, line: 16, column: 19 }, kind: "mouse", ...mouse }, 1),
    promises: [RESTING_PROMISE, facingPromise("baseSlide", "y", 180), facingPromise("leftButton", "y", 0), facingPromise("scrollWheel", "x", 0)],
  },
  "computerMouse-mousepad": {
    create: () => create({ location: { file, line: 20, column: 19 }, kind: "mousepad", ...pad }, 1),
    promises: [RESTING_PROMISE, facingPromise("padSurface", "y", 0)],
  },
  "computerMouse-left-pressed": {
    create: () => create({ location: { file, line: 24, column: 19 }, kind: "mouse", ...mouse }, 1),
    state: travelEndState("leftButton"),
    promises: [travelPromise("leftButton")],
  },
  "computerMouse-right-pressed": {
    create: () => create({ location: { file, line: 29, column: 19 }, kind: "mouse", ...mouse }, 1),
    state: travelEndState("rightButton"),
    promises: [travelPromise("rightButton")],
  },
  "computerMouse-pad-dimension-on-mouse": {
    create: () => create({ location: { file, line: 34, column: 19 }, kind: "mouse", ...mouse, padWidth: 0.2 }, 1),
    refused: true,
  },
};
