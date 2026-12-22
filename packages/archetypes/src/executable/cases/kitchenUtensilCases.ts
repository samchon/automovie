import { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const R = AutoMovieArchetypeKitchenUtensil.REFERENCE;

/** What a cook needs of the six hand utensils. */
export const kitchenUtensilCases: Readonly<Record<string, IArchetypeCase>> = {
  "kitchen-utensil-peeler": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 15, column: 19 }, kind: "peeler", ...R.peeler }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("grip", "y", 0), facingPromise("bladeEdge", "z", 0), spanPromise("x", "headWidth", ["blade"]),
      { name: "the blade is slotted for the peel", read: { type: "crossings", from: { site: "bladeEdge", offset: { y: 0.01 } }, to: { site: "bladeEdge", offset: { y: -0.01 } }, parts: ["blade"] }, equals: 0 },
    ],
  },
  "kitchen-utensil-grater": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 22, column: 19 }, kind: "grater", ...R.grater }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("topHandle", "y", 0), facingPromise("grateFace", "z", 0), facingPromise("base", "y", 180), spanPromise("x", "width", ["grateFace"]),
      { name: "the teeth stand out of the face", read: { type: "distance", from: { site: "grateFace" }, to: { parts: ["toothMiddle-0"], align: { z: "max" } }, along: "z" }, least: 0.002 },
      { name: "the box is open at its foot", read: { type: "crossings", from: { at: { y: -0.01 } }, to: { at: { y: 0.1 } } }, equals: 0 },
    ],
  },
  "kitchen-utensil-rolling-pin": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 30, column: 19 }, kind: "rollingPin", ...R.rollingPin }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "barrelLength", ["barrel"]),
      { name: "the hands stand a barrel and a handle apart", read: { type: "distance", from: { site: "rightHandle" }, to: { site: "leftHandle" }, along: "x" }, equals: R.rollingPin.barrelLength + R.rollingPin.handleLength },
    ],
  },
  "kitchen-utensil-spatula": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 37, column: 19 }, kind: "spatula", ...R.spatula }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("workingFace", "y", 0), spanPromise("x", "bladeWidth", ["blade"]), spanPromise("z", "bladeLength", ["blade"]),
      { name: "the blade slides flat under the food", read: { type: "extent", parts: ["blade"], along: "y", end: "min" }, equals: 0 },
    ],
  },
  "kitchen-utensil-whisk": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 44, column: 19 }, kind: "whisk", ...R.whisk }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the butt lies on the table too", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 1e-3 },
      { name: "the crown points along the handle", read: { type: "angle", from: { site: "workingFace", axis: "y" }, to: { site: "grip", axis: "x" } }, equals: 0, within: 1e-5 },
    ],
  },
  "kitchen-utensil-tongs": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 52, column: 19 }, kind: "tongs", ...R.tongs }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("leftTip", "x", 180), facingPromise("rightTip", "x", 0),
      { name: "the tips stand open", read: { type: "size", site: "tips", of: "length" }, equals: { read: { type: "dimension", id: "openWidth" } } },
      { name: "one hand spans the arms", read: { type: "size", site: "grip", of: "aperture" }, most: 0.08 },
    ],
  },
  "kitchen-utensil-tongs-closed": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 60, column: 19 }, kind: "tongs", ...R.tongs }, 1),
    state: travelEndState("leftArm"),
    promises: [
      travelPromise("leftArm"), travelPromise("rightArm"),
      { name: "the closed tips meet", read: { type: "distance", from: { site: "rightTip" }, to: { site: "leftTip" }, along: "x" }, equals: 0, within: 1e-6 },
    ],
  },
  "kitchen-utensil-peeler-head-narrower-than-handle": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 68, column: 19 }, kind: "peeler", ...R.peeler, headWidth: 0.02 }, 1),
    refused: true,
  },
  "kitchen-utensil-grater-without-finger-room": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 72, column: 19 }, kind: "grater", ...R.grater, handleRise: 0.03 }, 1),
    refused: true,
  },
  "kitchen-utensil-grater-openings-run-together": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 76, column: 19 }, kind: "grater", ...R.grater, holeWidth: 0.025 }, 1),
    refused: true,
  },
  "kitchen-utensil-pin-handle-thicker-than-barrel": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 80, column: 19 }, kind: "rollingPin", ...R.rollingPin, handleDiameter: 0.07 }, 1),
    refused: true,
  },
  "kitchen-utensil-tongs-shorter-than-opening": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 84, column: 19 }, kind: "tongs", ...R.tongs, armLength: 0.07 }, 1),
    refused: true,
  },
};
