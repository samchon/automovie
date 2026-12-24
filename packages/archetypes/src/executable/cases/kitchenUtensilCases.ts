import { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const R = AutoMovieArchetypeKitchenUtensil.REFERENCE;

/** Where the cases of other sizes are written. */
const LOCATION = { file: "src/executable/cases/kitchenUtensilCases.ts", line: 130, column: 3 } as const;
const create = AutoMovieArchetypeKitchenUtensil.create;
/** The wires of a whisk of five loops. */
const TEN: readonly string[] = Array.from({ length: 10 }, (_, i) => `wire-${i}`);
/** The whisk's twelve wires. */
const WIRES: readonly string[] = Array.from({ length: 12 }, (_, i) => `wire-${i}`);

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
      { name: "the belly of the loops lies on the table", read: { type: "extent", parts: WIRES, along: "y", end: "min" }, most: 1e-3 },
      { name: "the loops stand out of the handle's end", read: { type: "distance", from: { parts: ["handle"], align: { z: "max" } }, to: { parts: WIRES, align: { z: "max" } }, along: "z" }, least: 0.9 * R.whisk.headLength },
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
    refused: "The arms spread from the handle to the blade.",
  },
  "kitchen-utensil-grater-without-finger-room": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 72, column: 19 }, kind: "grater", ...R.grater, handleRise: 0.03 }, 1),
    refused: "The fingers pass under the top handle.",
  },
  "kitchen-utensil-grater-openings-run-together": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 76, column: 19 }, kind: "grater", ...R.grater, holeWidth: 0.025 }, 1),
    refused: "The openings stand apart across the face.",
  },
  "kitchen-utensil-pin-handle-thicker-than-barrel": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 80, column: 19 }, kind: "rollingPin", ...R.rollingPin, handleDiameter: 0.07 }, 1),
    refused: "The handles are narrower than the barrel.",
  },
  "kitchen-utensil-tongs-shorter-than-opening": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 84, column: 19 }, kind: "tongs", ...R.tongs, armLength: 0.07 }, 1),
    refused: "The arms are longer than their opening.",
  },
  "kitchen-utensil-grater-openings-run-up": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 88, column: 19 }, kind: "grater", ...R.grater, holeHeight: 0.03 }, 1),
    refused: "The openings stand apart up the face.",
  },
  "kitchen-utensil-peeler-blade-on-table": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 92, column: 19 }, kind: "peeler", ...R.peeler, bladeDepth: 0.03 }, 1),
    refused: "The blade lies clear of the table beside the handle.",
  },
  "kitchen-utensil-spatula-blade-thicker-than-handle": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 96, column: 19 }, kind: "spatula", ...R.spatula, bladeThickness: 0.02 }, 1),
    refused: "The blade is thinner than the handle.",
  },
  "kitchen-utensil-whisk-loops-too-short": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 100, column: 19 }, kind: "whisk", ...R.whisk, headLength: 0.03 }, 1),
    refused: "Each loop reaches at least the radius of its crown.",
  },
  "kitchen-utensil-whisk-loops-inside-handle": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 104, column: 19 }, kind: "whisk", ...R.whisk, headWidth: 0.02 }, 1),
    refused: "The loops are wider than the handle.",
  },
  "kitchen-utensil-tongs-tips-inside-bend": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 108, column: 19 }, kind: "tongs", ...R.tongs, openWidth: 0.03 }, 1),
    refused: "The arms spread from the bend to the open tips.",
  },
  "kitchen-utensil-tongs-strip-fills-bend": {
    create: () => AutoMovieArchetypeKitchenUtensil.create({ location: { file: "src/executable/cases/kitchenUtensilCases.ts", line: 112, column: 19 }, kind: "tongs", ...R.tongs, armThickness: 0.01 }, 1),
    refused: "The strip bends round an open eye.",
  },
  "kitchen-utensil-rolling-pin-turning": {
    create: () => create({ location: LOCATION, kind: "rollingPin", ...R.rollingPin }, 1),
    state: { roll: 1080 },
    promises: [
      RESTING_PROMISE,
      { name: "the barrel turns past a whole turn", read: { type: "travel", joint: "roll" }, equals: 1080 },
      facingPromise("leftHandle", "y", 0), facingPromise("rightHandle", "y", 0), facingPromise("barrel", "y", 0),
    ],
  },
  "kitchen-utensil-peeler-small": {
    create: () => create({ location: LOCATION, kind: "peeler", handleLength: 0.1, handleDiameter: 0.018, headLength: 0.04, headWidth: 0.045, bladeDepth: 0.009, armDiameter: 0.005, bladeThickness: 0.001, slotWidth: 0.003, mass: 0.045 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "headWidth", ["blade"]), spanPromise("z", "bladeThickness", ["blade"]), spanPromise("y", "bladeDepth", ["blade"]),
      { name: "the blade is open at its middle", read: { type: "crossings", from: { site: "bladeEdge", offset: { y: 0.01 } }, to: { site: "bladeEdge", offset: { y: -0.01 } }, parts: ["blade"] }, equals: 0 },
      { name: "the blade is steel beside its slot", read: { type: "crossings", from: { site: "bladeEdge", offset: { y: 0.01, z: 0.002 } }, to: { site: "bladeEdge", offset: { y: -0.01, z: 0.002 } }, parts: ["blade"] }, least: 1 },
    ],
  },
  "kitchen-utensil-grater-fine": {
    create: () => create({ location: LOCATION, kind: "grater", width: 0.09, depth: 0.06, height: 0.18, wallThickness: 0.001, holeWidth: 0.007, holeHeight: 0.01, handleRise: 0.045, handleDiameter: 0.012, gripRoom: 0.03, toothRise: 0.003, columns: 5, rows: 8, mass: 0.22 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "width", ["grateFace"]), spanPromise("y", "height", ["grateFace"]),
      { name: "five columns share the width", read: { type: "distance", from: { parts: ["tooth0-0"], align: { x: "min" } }, to: { parts: ["tooth4-0"], align: { x: "min" } }, along: "x" }, equals: 0.06, within: 1e-9 },
      { name: "eight openings share the height", read: { type: "distance", from: { parts: ["tooth0-0"], align: { y: "min" } }, to: { parts: ["tooth0-7"], align: { y: "min" } }, along: "y" }, equals: 0.14, within: 1e-9 },
      { name: "the teeth stand out by their own rise", read: { type: "distance", from: { site: "grateFace" }, to: { parts: ["tooth2-0"], align: { z: "max" } }, along: "z" }, least: 0.0025 },
    ],
  },
  "kitchen-utensil-rolling-pin-long": {
    create: () => create({ location: LOCATION, kind: "rollingPin", barrelLength: 0.38, barrelDiameter: 0.07, handleLength: 0.12, handleDiameter: 0.028, rodDiameter: 0.012, mass: 1.1 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "barrelLength", ["barrel"]), spanPromise("y", "barrelDiameter", ["barrel"]), spanPromise("y", "rodDiameter", ["rod"]),
      { name: "the hands stand a barrel and a handle apart", read: { type: "distance", from: { site: "rightHandle" }, to: { site: "leftHandle" }, along: "x" }, equals: 0.5 },
    ],
  },
  "kitchen-utensil-spatula-four-slots": {
    create: () => create({ location: LOCATION, kind: "spatula", handleLength: 0.12, handleWidth: 0.022, handleThickness: 0.014, neckLength: 0.05, bladeLength: 0.08, bladeWidth: 0.06, bladeThickness: 0.002, neckDiameter: 0.006, slotWidth: 0.005, slots: 4, mass: 0.06 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("workingFace", "y", 0), spanPromise("x", "bladeWidth", ["blade"]), spanPromise("y", "bladeThickness", ["blade"]),
      { name: "steel stands between the two middle slots", read: { type: "crossings", from: { site: "workingFace", offset: { y: 0.01 } }, to: { site: "workingFace", offset: { y: -0.01 } }, parts: ["blade"] }, least: 1 },
      { name: "the slot beside it is open", read: { type: "crossings", from: { site: "workingFace", offset: { x: 0.006, y: 0.01 } }, to: { site: "workingFace", offset: { x: 0.006, y: -0.01 } }, parts: ["blade"] }, equals: 0 },
    ],
  },
  "kitchen-utensil-whisk-five-loops": {
    create: () => create({ location: LOCATION, kind: "whisk", handleLength: 0.1, handleDiameter: 0.02, headLength: 0.12, headWidth: 0.06, wireDiameter: 0.0018, loops: 5, mass: 0.07 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "a wire of the odd loops lies on the table", read: { type: "extent", parts: TEN, along: "y", end: "min" }, most: 1e-3 },
      { name: "the crown points along the handle", read: { type: "angle", from: { site: "workingFace", axis: "y" }, to: { site: "grip", axis: "x" } }, equals: 0, within: 1e-5 },
    ],
  },
  "kitchen-utensil-tongs-long-closed": {
    create: () => create({ location: LOCATION, kind: "tongs", armLength: 0.3, armWidth: 0.022, armThickness: 0.002, openWidth: 0.1, tipLength: 0.03, tipThickness: 0.008, mass: 0.16 }, 1),
    state: travelEndState("leftArm"),
    promises: [
      travelPromise("leftArm"), travelPromise("rightArm"),
      { name: "the closed tips meet", read: { type: "distance", from: { site: "rightTip" }, to: { site: "leftTip" }, along: "x" }, equals: 0, within: 1e-6 },
    ],
  },
  "kitchen-utensil-tongs-long": {
    create: () => create({ location: LOCATION, kind: "tongs", armLength: 0.3, armWidth: 0.022, armThickness: 0.002, openWidth: 0.1, tipLength: 0.03, tipThickness: 0.008, mass: 0.16 }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("z", "tipLength", ["tipLeft"]), spanPromise("x", "tipThickness", ["tipLeft"]),
      { name: "the tips stand open", read: { type: "size", site: "tips", of: "length" }, equals: { read: { type: "dimension", id: "openWidth" } } },
    ],
  },
  ...refusalCases((change: Readonly<{ armDiameter?: number; slotWidth?: number }>) => create({ location: LOCATION, kind: "peeler", ...R.peeler, ...change }, 1), {
    "kitchen-utensil-peeler-arms-thicker-than-handle": [{ armDiameter: 0.03 }, "The arms are no thicker than the handle."],
    "kitchen-utensil-peeler-slot-takes-the-blade": [{ slotWidth: 0.007 }, "The slot leaves the blade its two edges."],
  }),
  ...refusalCases((change: Readonly<{ gripRoom?: number; columns?: number }>) => create({ location: LOCATION, kind: "grater", ...R.grater, ...change }, 1), {
    "kitchen-utensil-grater-for-thicker-fingers": [{ gripRoom: 0.045 }, "The fingers pass under the top handle."],
    "kitchen-utensil-grater-too-many-columns": [{ columns: 7 }, "The openings stand apart across the face."],
  }),
  ...refusalCases((change: Readonly<{ rodDiameter?: number }>) => create({ location: LOCATION, kind: "rollingPin", ...R.rollingPin, ...change }, 1), {
    "kitchen-utensil-pin-rod-wider-than-its-handles": [{ rodDiameter: 0.02 }, "The rod ends inside the handles."],
  }),
  ...refusalCases((change: Readonly<{ slotWidth?: number; neckDiameter?: number }>) => create({ location: LOCATION, kind: "spatula", ...R.spatula, ...change }, 1), {
    "kitchen-utensil-spatula-slots-run-together": [{ slotWidth: 0.02 }, "The slots leave steel between them."],
    "kitchen-utensil-spatula-neck-thicker-than-handle": [{ neckDiameter: 0.02 }, "The neck runs into the handle."],
  }),
  ...refusalCases((change: Readonly<{ tipLength?: number; tipThickness?: number }>) => create({ location: LOCATION, kind: "tongs", ...R.tongs, ...change }, 1), {
    "kitchen-utensil-tongs-tips-longer-than-arms": [{ tipLength: 0.3 }, "Each tip ends an arm that is longer than itself."],
    "kitchen-utensil-tongs-tips-fill-the-opening": [{ tipThickness: 0.09 }, "The open tips leave room for food."],
  }),
};
