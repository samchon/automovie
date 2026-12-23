import { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { padPromises } from "./internal/padPromises";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const R = AutoMovieArchetypeHairCare.REFERENCE;

/** What a head of hair needs of two brushes and a dryer. */
export const hairCareCases: Readonly<Record<string, IArchetypeCase>> = {
  "hair-care-paddle": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 16, column: 19 }, kind: "hairbrush", ...R.hairbrush }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("grip", "y", 0), facingPromise("bristleFace", "y", 0),
      spanPromise("x", "headWidth", ["head"]), spanPromise("z", "headLength", ["head"]),
      { name: "the bristles end in the working face", read: { type: "distance", from: { parts: ["bristleD-0"], align: { y: "max" } }, to: { site: "bristleFace" }, along: "y" }, equals: 0, within: 1e-6 },
    ],
  },
  "hair-care-round": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 24, column: 19 }, kind: "hairbrush", ...R.round }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the butt lies on the table beside the bristles", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 2e-3 },
      { name: "bristles stand out all round the barrel", read: { type: "extent", parts: ["bristleD-0", "bristleD-6"], along: "x" }, least: R.round.headWidth + 2 * R.round.bristleLength },
      { name: "the handle runs along the barrel", read: { type: "angle", from: { site: "grip", axis: "x" }, to: { site: "bristleFace", axis: "y" } }, equals: 90, within: 1e-5 },
    ],
  },
  "hair-care-dryer-off": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 33, column: 19 }, kind: "hairdryer", ...R.hairdryer }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("nozzle", "z", 0), facingPromise("grip", "z", 180), facingPromise("cordTail", "y", 180), facingPromise("powerSwitch", "z", 0),
      { name: "air passes from the housing through the nozzle", read: { type: "crossings", from: { site: "nozzle", offset: { y: 0.01 } }, to: { site: "nozzle", offset: { y: -0.06 } }, parts: ["nozzle", "housing"] }, equals: 0 },
    ],
  },
  "hair-care-dryer-switched-on": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 40, column: 19 }, kind: "hairdryer", ...R.hairdryer }, 1),
    state: travelEndState("powerSwitch"),
    promises: [
      travelPromise("powerSwitch"),
      ...padPromises("powerSwitchPad", "powerSwitch", "z", "max"),
      { name: "the thumb's place goes with the switch", read: { type: "distance", from: { parts: ["powerSwitch"], align: { y: "min" } }, to: { site: "powerSwitchPad" }, along: "y" }, equals: { read: { type: "size", site: "powerSwitchPad", of: "width" }, times: 0.5 } },
      { name: "the switch travels as far as it states", read: { type: "size", site: "powerSwitch", of: "travel" }, equals: { read: { type: "dimension", id: "switchTravel" } } },
      { name: "the switch stops below the housing", read: { type: "gap", from: ["powerSwitch"], to: ["housing"] }, least: 0.001 },
    ],
  },
  "hair-care-nozzle-wider-than-housing": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 51, column: 19 }, kind: "hairdryer", ...R.hairdryer, nozzleDiameter: 0.1 }, 1),
    refused: "The nozzle narrows from the housing.",
  },
  "hair-care-switch-into-housing": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 55, column: 19 }, kind: "hairdryer", ...R.hairdryer, switchTravel: 0.03 }, 1),
    refused: "The switch stops below the housing.",
  },
  "hair-care-head-narrower-than-handle": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 59, column: 19 }, kind: "hairbrush", ...R.hairbrush, headWidth: 0.03 }, 1),
    refused: "The handle runs into a wider head.",
  },
  "hair-care-dryer-handle-deeper-than-housing": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 63, column: 19 }, kind: "hairdryer", ...R.hairdryer, handleDepth: 0.2 }, 1),
    refused: "The handle stands under the full round of the housing.",
  },
};
