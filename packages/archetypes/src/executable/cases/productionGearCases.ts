import { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeProductionGear.create;
const layout = AutoMovieArchetypeProductionGear.REFERENCE;
const file = "src/executable/cases/productionGearCases.ts";

/** What a crew needs of the slate, pole and camera rig. */
export const productionGearCases: Readonly<Record<string, IArchetypeCase>> = {
  "productionGear-clapperboard": {
    create: () => create({ location: { file, line: 15, column: 19 }, kind: "clapperboard", ...layout.clapperboard }, 1),
    promises: [RESTING_PROMISE, facingPromise("slateGrip", "z", 0)],
  },
  "productionGear-clapperboard-open": {
    create: () => create({ location: { file, line: 19, column: 19 }, kind: "clapperboard", ...layout.clapperboard }, 1),
    state: travelEndState("hinge"),
    promises: [travelPromise("hinge")],
  },
  "productionGear-boom-pole": {
    create: () => create({ location: { file, line: 24, column: 19 }, kind: "boomPole", ...layout.boomPole }, 1),
    promises: [RESTING_PROMISE, facingPromise("micCapsule", "x", 0)],
  },
  "productionGear-boom-pole-extended": {
    create: () => create({ location: { file, line: 28, column: 19 }, kind: "boomPole", ...layout.boomPole }, 1),
    state: travelEndState("extension"),
    promises: [travelPromise("extension")],
  },
  "productionGear-rig": {
    create: () => create({ location: { file, line: 33, column: 19 }, kind: "tripodCameraRig", ...layout.tripodCameraRig }, 1),
    promises: [facingPromise("viewfinder", "z", 180)],
  },
  "productionGear-rig-tilted": {
    create: () => create({ location: { file, line: 37, column: 19 }, kind: "tripodCameraRig", ...layout.tripodCameraRig }, 1),
    state: travelEndState("tilt", "reverse"),
    promises: [travelPromise("tilt", "reverse")],
  },
  "productionGear-short-inner": {
    create: () => create({ location: { file, line: 42, column: 19 }, kind: "boomPole", ...layout.boomPole, extension: 1.3 }, 1),
    refused: true,
  },
};
