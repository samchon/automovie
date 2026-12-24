import { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { placedAt } from "./internal/placedAt";
import { spanPromise } from "./internal/spanPromise";
import { padPromises } from "./internal/padPromises";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const R = AutoMovieArchetypeHairCare.REFERENCE;

const FILE = "src/executable/cases/hairCareCases.ts";
/** A wide paddle, a thin round brush and a travel dryer of an author's own sizes. */
const OWN = {
  paddle: {
    head: "paddle", handleLength: 0.12, handleWidth: 0.026, handleThickness: 0.02,
    headLength: 0.11, headWidth: 0.09, headThickness: 0.014, bristleLength: 0.018,
    bristleRadius: 0.0008, bristleSpacing: 0.012, bristleField: [4, 6, 8, 6, 4], mass: 0.15,
  },
  round: {
    head: "round", handleLength: 0.1, handleWidth: 0.02, handleThickness: 0.018,
    headLength: 0.09, headWidth: 0.025, bristleLength: 0.01, bristleRadius: 0.0006,
    rings: 5, ringBristles: 8, mass: 0.05,
  },
  dryer: {
    bodyDiameter: 0.07, bodyLength: 0.14, nozzleDiameter: 0.045, nozzleLength: 0.03,
    handleLength: 0.1, handleWidth: 0.026, handleDepth: 0.03, handleSetback: 0.05,
    switchTravel: 0.006, motorMass: 0.12, mass: 0.35,
  },
} as const;
/** What a head of hair needs of two brushes and a dryer. */
export const hairCareCases: Readonly<Record<string, IArchetypeCase>> = {
  "hair-care-paddle": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 16, column: 19 }, kind: "hairbrush", ...R.hairbrush }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("grip", "y", 0), facingPromise("bristleFace", "y", 0),
      spanPromise("x", "headWidth", ["head"]), spanPromise("z", "headLength", ["head"]),
      { name: "the bristles end in the working face", read: { type: "distance", from: { parts: ["bristle4-0"], align: { y: "max" } }, to: { site: "bristleFace" }, along: "y" }, equals: 0, within: 1e-6 },
    ],
  },
  "hair-care-round": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 24, column: 19 }, kind: "hairbrush", ...R.round }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the butt lies on the table beside the bristles", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 2e-3 },
      { name: "bristles stand out all round the barrel", read: { type: "extent", parts: ["bristle4-0", "bristle4-6"], along: "x" }, least: R.round.headWidth + 2 * R.round.bristleLength },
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
  "hair-care-paddle-own-sizes": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: FILE, line: 84, column: 19 }, kind: "hairbrush", ...OWN.paddle }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "headWidth", ["head"]),
      { name: "the middle column's bristles reach its seven steps", read: { type: "extent", parts: ["bristle3-0", "bristle3-7"], along: "z" }, equals: 7 * OWN.paddle.bristleSpacing + 2 * OWN.paddle.bristleRadius, within: 1e-6 },
      { name: "the bristles end in the working face", read: { type: "distance", from: { parts: ["bristle3-0"], align: { y: "max" } }, to: { site: "bristleFace" }, along: "y" }, equals: 0, within: 1e-6 },
    ],
  },
  "hair-care-round-own-sizes": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: FILE, line: 92, column: 19 }, kind: "hairbrush", ...OWN.round }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "opposite bristles of the last ring span the brush", read: { type: "extent", parts: ["bristle5-0", "bristle5-4"], along: "x" }, least: OWN.round.headWidth + 2 * OWN.round.bristleLength },
    ],
  },
  "hair-care-dryer-own-sizes": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: FILE, line: 99, column: 19 }, kind: "hairdryer", ...OWN.dryer }, 1),
    state: travelEndState("powerSwitch"),
    promises: [
      travelPromise("powerSwitch"), MASS_PROMISE,
      ...placedAt("grip", { x: 0, y: OWN.dryer.handleLength / 2, z: OWN.dryer.handleSetback }),
      { name: "the switch stops below the housing", read: { type: "gap", from: ["powerSwitch"], to: ["housing"] }, least: 0.001 },
    ],
  },
  "hair-care-dryer-own-build": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: FILE, line: 107, column: 19 }, kind: "hairdryer", ...R.hairdryer, build: { tip: 0.6, tipBore: 0.5, switchPlace: 0.5, spokes: 6 } }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the tip is as wide as its maker states", read: { type: "size", site: "nozzle", of: "width" }, equals: 0.5 * R.hairdryer.nozzleDiameter, within: 1e-9 },
    ],
  },
  "hair-care-bristles-past-cushion": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: FILE, line: 108, column: 19 }, kind: "hairbrush", ...R.hairbrush, bristleSpacing: 0.015 }, 1),
    faults: "The longest column of bristles stands on the cushion.",
  },
  "hair-care-dryer-handle-under-nozzle": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: FILE, line: 112, column: 19 }, kind: "hairdryer", ...R.hairdryer, handleSetback: 0.15 }, 1),
    faults: "The handle stands behind the housing's narrowing.",
  },
  "hair-care-dryer-all-motor": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: FILE, line: 116, column: 19 }, kind: "hairdryer", ...R.hairdryer, motorMass: 0.6 }, 1),
    faults: "The motor is a part of the dryer's mass.",
  },
  "hair-care-nozzle-wider-than-housing": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 51, column: 19 }, kind: "hairdryer", ...R.hairdryer, nozzleDiameter: 0.1 }, 1),
    faults: "The nozzle narrows from the housing.",
  },
  "hair-care-switch-into-housing": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 55, column: 19 }, kind: "hairdryer", ...R.hairdryer, switchTravel: 0.03 }, 1),
    faults: "powerSwitch enters",
  },
  "hair-care-head-narrower-than-handle": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 59, column: 19 }, kind: "hairbrush", ...R.hairbrush, headWidth: 0.03 }, 1),
    faults: "The handle runs into a wider head.",
  },
  "hair-care-dryer-handle-deeper-than-housing": {
    create: () => AutoMovieArchetypeHairCare.create({ location: { file: "src/executable/cases/hairCareCases.ts", line: 63, column: 19 }, kind: "hairdryer", ...R.hairdryer, handleDepth: 0.2 }, 1),
    faults: "The handle stands under the full round of the housing.",
  },
};
