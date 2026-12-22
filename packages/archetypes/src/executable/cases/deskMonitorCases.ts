import { AutoMovieArchetypeDeskMonitor } from "../../models/props/instrument/AutoMovieArchetypeDeskMonitor";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeDeskMonitor.create;
const single = AutoMovieArchetypeDeskMonitor.REFERENCE.single;
const dual = AutoMovieArchetypeDeskMonitor.REFERENCE.dualStand;
const file = "src/executable/cases/deskMonitorCases.ts";

/** What an eye, a hand and a desk need of the monitor. */
export const deskMonitorCases: Readonly<Record<string, IArchetypeCase>> = {
  "deskMonitor-single": {
    create: () => create({ location: { file, line: 16, column: 19 }, kind: "single", ...single }, 1),
    promises: [RESTING_PROMISE, facingPromise("screen", "z", 0), facingPromise("baseSupport", "y", 180)],
  },
  "deskMonitor-dual": {
    create: () => create({ location: { file, line: 20, column: 19 }, kind: "dualStand", ...dual }, 1),
    promises: [RESTING_PROMISE, facingPromise("secondScreen", "z", 0), facingPromise("secondBezelGrip", "y", 0)],
  },
  "deskMonitor-raised": {
    create: () => create({ location: { file, line: 24, column: 19 }, kind: "single", ...single }, 1),
    state: travelEndState("height"),
    promises: [travelPromise("height")],
  },
  "deskMonitor-tipped-back": {
    create: () => create({ location: { file, line: 29, column: 19 }, kind: "single", ...single }, 1),
    state: travelEndState("tilt", "reverse"),
    promises: [travelPromise("tilt", "reverse")],
  },
  "deskMonitor-power-pressed": {
    create: () => create({ location: { file, line: 34, column: 19 }, kind: "single", ...single }, 1),
    state: travelEndState("powerButton"),
    promises: [travelPromise("powerButton")],
  },
  "deskMonitor-gap-on-single": {
    create: () => create({ location: { file, line: 39, column: 19 }, kind: "single", ...single, screenGap: 0.02 }, 1),
    refused: true,
  },
};
