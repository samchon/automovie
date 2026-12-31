import { AutoMovieArchetypeHairCare } from "../../templates/props/AutoMovieArchetypeHairCare";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { placedAt } from "./internal/placedAt";
import { spanPromise } from "./internal/spanPromise";
import { padPromises } from "./internal/padPromises";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { asPartCase } from "./internal/asPartCase";

const R = AutoMovieArchetypeHairCare.REFERENCE;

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
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairbrush", ...R.hairbrush, kg: R.hairbrush.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("grip", "y", 0), facingPromise("bristleFace", "y", 0),
      spanPromise("x", "headWidth", ["head"]), spanPromise("z", "headLength", ["head"]),
      { name: "the bristles end in the working face", read: { type: "distance", from: { parts: ["bristle4-0"], align: { y: "max" } }, to: { site: "bristleFace" }, along: "y" }, equals: 0, within: 1e-6 },
    ],
  },
  "hair-care-round": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairbrush", ...R.round, kg: R.round.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the butt lies on the table beside the bristles", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 2e-3 },
      { name: "bristles stand out all round the barrel", read: { type: "extent", parts: ["bristle4-0", "bristle4-6"], along: "x" }, least: R.round.headWidth + 2 * R.round.bristleLength },
      { name: "the handle runs along the barrel", read: { type: "angle", from: { site: "grip", axis: "x" }, to: { site: "bristleFace", axis: "y" } }, equals: 90, within: 1e-5 },
    ],
  },
  "hair-care-dryer-off": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...R.hairdryer, kg: R.hairdryer.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("nozzle", "z", 0), facingPromise("grip", "z", 180), facingPromise("cordTail", "y", 180), facingPromise("powerSwitch", "z", 0),
      { name: "air passes from the housing through the nozzle", read: { type: "crossings", from: { site: "nozzle", offset: { y: 0.01 } }, to: { site: "nozzle", offset: { y: -0.06 } }, parts: ["nozzle", "housing"] }, equals: 0 },
    ],
  },
  "hair-care-dryer-switched-on": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...R.hairdryer, kg: R.hairdryer.mass }), { seed: 1 }),
    state: travelEndState("powerSwitch"),
    promises: [
      travelPromise("powerSwitch"),
      ...padPromises("powerSwitchPush", "powerSwitch", "z", "max"),
      { name: "the thumb's place goes with the switch", read: { type: "distance", from: { parts: ["powerSwitch"], align: { y: "min" } }, to: { site: "powerSwitchPush" }, along: "y" }, equals: { read: { type: "size", site: "powerSwitchPush", of: "width" }, times: 0.5 } },
      { name: "the switch travels as far as it states", read: { type: "size", site: "powerSwitch", of: "travel" }, equals: { read: { type: "dimension", id: "switchTravel" } } },
      { name: "the switch stops below the housing", read: { type: "gap", from: ["powerSwitch"], to: ["housing"] }, least: 0.001 },
    ],
  },
  "hair-care-paddle-own-sizes": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairbrush", ...OWN.paddle, kg: OWN.paddle.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "headWidth", ["head"]),
      { name: "the middle column's bristles reach its seven steps", read: { type: "extent", parts: ["bristle3-0", "bristle3-7"], along: "z" }, equals: 7 * OWN.paddle.bristleSpacing + 2 * OWN.paddle.bristleRadius, within: 1e-6 },
      { name: "the bristles end in the working face", read: { type: "distance", from: { parts: ["bristle3-0"], align: { y: "max" } }, to: { site: "bristleFace" }, along: "y" }, equals: 0, within: 1e-6 },
    ],
  },
  "hair-care-round-own-sizes": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairbrush", ...OWN.round, kg: OWN.round.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "opposite bristles of the last ring span the brush", read: { type: "extent", parts: ["bristle5-0", "bristle5-4"], along: "x" }, least: OWN.round.headWidth + 2 * OWN.round.bristleLength },
    ],
  },
  "hair-care-dryer-own-sizes": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...OWN.dryer, kg: OWN.dryer.mass }), { seed: 1 }),
    state: travelEndState("powerSwitch"),
    promises: [
      travelPromise("powerSwitch"), MASS_PROMISE,
      ...placedAt("grip", { x: 0, y: OWN.dryer.handleLength / 2, z: OWN.dryer.handleSetback }),
      { name: "the switch stops below the housing", read: { type: "gap", from: ["powerSwitch"], to: ["housing"] }, least: 0.001 },
    ],
  },
  "hair-care-dryer-own-build": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...R.hairdryer, kg: R.hairdryer.mass, build: { tip: 0.6, tipBore: 0.5, switchPlace: 0.5, spokes: 6 } }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the tip is as wide as its maker states", read: { type: "size", site: "nozzle", of: "width" }, equals: 0.5 * R.hairdryer.nozzleDiameter, within: 1e-9 },
    ],
  },
  "hair-care-bristles-past-cushion": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairbrush", ...R.hairbrush, kg: R.hairbrush.mass, bristleSpacing: 0.015 }), { seed: 1 }),
    faults: "The longest column of bristles stands on the cushion.",
  },
  "hair-care-dryer-handle-under-nozzle": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...R.hairdryer, kg: R.hairdryer.mass, handleSetback: 0.15 }), { seed: 1 }),
    faults: "The handle stands behind the housing's narrowing.",
  },
  "hair-care-dryer-all-motor": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...R.hairdryer, kg: R.hairdryer.mass, motorMass: 0.6 }), { seed: 1 }),
    faults: "The motor is a part of the dryer's mass.",
  },
  "hair-care-nozzle-wider-than-housing": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...R.hairdryer, kg: R.hairdryer.mass, nozzleDiameter: 0.1 }), { seed: 1 }),
    promises: [MASS_PROMISE],
  },
  "hair-care-switch-into-housing": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...R.hairdryer, kg: R.hairdryer.mass, switchTravel: 0.03 }), { seed: 1 }),
    faults: "powerSwitch enters",
  },
  "hair-care-head-narrower-than-handle": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairbrush", ...R.hairbrush, kg: R.hairbrush.mass, headWidth: 0.03 }), { seed: 1 }),
    promises: [MASS_PROMISE],
  },
  "hair-care-dryer-handle-deeper-than-housing": {
    create: () => asPartCase("case", AutoMovieArchetypeHairCare.part({ kind: "hairdryer", ...R.hairdryer, kg: R.hairdryer.mass, handleDepth: 0.2 }), { seed: 1 }),
    faults: "The handle stands under the full round of the housing.",
  },
};
