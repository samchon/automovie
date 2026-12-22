import { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeCameraStand.create;
const tripod = AutoMovieArchetypeCameraStand.REFERENCE.tripod;
const ring = AutoMovieArchetypeCameraStand.REFERENCE.ringLightStand;
const file = "src/executable/cases/cameraStandCases.ts";

/** What a camera, a phone and a presenter need of the stand. */
export const cameraStandCases: Readonly<Record<string, IArchetypeCase>> = {
  "cameraStand-tripod": {
    create: () => create({ location: { file, line: 16, column: 19 }, kind: "tripod", ...tripod }, 1),
    promises: [RESTING_PROMISE, facingPromise("lensTarget", "z", 0), facingPromise("mountSocket", "y", 0)],
  },
  "cameraStand-ring-light": {
    create: () => create({ location: { file, line: 20, column: 19 }, kind: "ringLightStand", ...ring }, 1),
    promises: [RESTING_PROMISE, facingPromise("lensTarget", "z", 0)],
  },
  "cameraStand-raised": {
    create: () => create({ location: { file, line: 24, column: 19 }, kind: "tripod", ...tripod }, 1),
    state: travelEndState("height"),
    promises: [travelPromise("height")],
  },
  "cameraStand-panned": {
    create: () => create({ location: { file, line: 29, column: 19 }, kind: "tripod", ...tripod }, 1),
    state: travelEndState("pan", "reverse"),
    promises: [travelPromise("pan", "reverse")],
  },
  "cameraStand-tipped-up": {
    create: () => create({ location: { file, line: 34, column: 19 }, kind: "tripod", ...tripod }, 1),
    state: travelEndState("tilt", "reverse"),
    promises: [travelPromise("tilt", "reverse")],
  },
  "cameraStand-switched": {
    create: () => create({ location: { file, line: 39, column: 19 }, kind: "tripod", ...tripod }, 1),
    state: travelEndState("powerSwitch"),
    promises: [travelPromise("powerSwitch")],
  },
  "cameraStand-ring-on-tripod": {
    create: () => create({ location: { file, line: 44, column: 19 }, kind: "tripod", ...tripod, ringDiameter: 0.3 }, 1),
    refused: true,
  },
};
