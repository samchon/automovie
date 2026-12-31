import { AutoMovieArchetypeKitchenUtensil } from "../../templates/props/AutoMovieArchetypeKitchenUtensil";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { asPartCase } from "./internal/asPartCase";

const R = AutoMovieArchetypeKitchenUtensil.REFERENCE;

/** The wires of a whisk of five loops. */
const TEN: readonly string[] = Array.from({ length: 10 }, (_, i) => `wire-${i}`);
/** The whisk's twelve wires. */
const WIRES: readonly string[] = Array.from({ length: 12 }, (_, i) => `wire-${i}`);

/** What a cook needs of the six hand utensils. */
export const kitchenUtensilCases: Readonly<Record<string, IArchetypeCase>> = {
  "kitchen-utensil-peeler": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "peeler", ...R.peeler, kg: R.peeler.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("grip", "y", 0), facingPromise("bladeEdge", "z", 0), spanPromise("x", "headWidth", ["blade"]),
      { name: "the blade is slotted for the peel", read: { type: "crossings", from: { site: "bladeEdge", offset: { y: 0.01 } }, to: { site: "bladeEdge", offset: { y: -0.01 } }, parts: ["blade"] }, equals: 0 },
    ],
  },
  "kitchen-utensil-peeler-swivelled": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "peeler", ...R.peeler, kg: R.peeler.mass, swivel: 30 }), { seed: 1 }),
    state: { swivel: 30 },
    promises: [
      MASS_PROMISE,
      { name: "the blade has turned as far as stated", read: { type: "angle", from: { site: "bladeEdge", axis: "y" }, to: "z" }, equals: 30, within: 1e-6 },
      { name: "the edge still runs across the arms", read: { type: "angle", from: { site: "bladeEdge", axis: "x" }, to: "x" }, equals: 0, within: 1e-6 },
    ],
  },
  "kitchen-utensil-grater": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", ...R.grater, kg: R.grater.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("grip", "y", 0), facingPromise("grateFace", "z", 0), facingPromise("rest", "y", 180), spanPromise("x", "width", ["grateFace"]),
      { name: "the teeth stand out of the face", read: { type: "distance", from: { site: "grateFace" }, to: { parts: ["tooth1-0"], align: { z: "max" } }, along: "z" }, least: 0.002 },
      { name: "the box is open at its foot", read: { type: "crossings", from: { at: { y: -0.01 } }, to: { at: { y: 0.1 } } }, equals: 0 },
    ],
  },
  "kitchen-utensil-rolling-pin": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "rollingPin", ...R.rollingPin, kg: R.rollingPin.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "barrelLength", ["barrel"]),
      { name: "the hands stand a barrel and a handle apart", read: { type: "distance", from: { site: "rightGrip" }, to: { site: "leftGrip" }, along: "x" }, equals: R.rollingPin.barrelLength + R.rollingPin.handleLength },
    ],
  },
  "kitchen-utensil-spatula": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula", ...R.spatula, kg: R.spatula.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("workingFace", "y", 0), spanPromise("x", "bladeWidth", ["blade"]), spanPromise("z", "bladeLength", ["blade"]),
      { name: "the blade slides flat under the food", read: { type: "extent", parts: ["blade"], along: "y", end: "min" }, equals: 0 },
    ],
  },
  "kitchen-utensil-whisk": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "whisk", ...R.whisk, kg: R.whisk.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the butt lies on the table too", read: { type: "extent", parts: ["handle"], along: "y", end: "min" }, most: 1e-3 },
      { name: "the belly of the loops lies on the table", read: { type: "extent", parts: WIRES, along: "y", end: "min" }, most: 1e-3 },
      { name: "the loops stand out of the handle's end", read: { type: "distance", from: { parts: ["handle"], align: { z: "max" } }, to: { parts: WIRES, align: { z: "max" } }, along: "z" }, least: 0.9 * R.whisk.headLength },
      { name: "the crown points along the handle", read: { type: "angle", from: { site: "workingFace", axis: "y" }, to: { site: "grip", axis: "x" } }, equals: 0, within: 1e-5 },
    ],
  },
  "kitchen-utensil-tongs": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", ...R.tongs, kg: R.tongs.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("leftTip", "x", 180), facingPromise("rightTip", "x", 0),
      { name: "the tips stand open", read: { type: "size", site: "tips", of: "length" }, equals: { read: { type: "dimension", id: "openWidth" } } },
      { name: "one hand spans the arms", read: { type: "size", site: "grip", of: "aperture" }, most: 0.08 },
    ],
  },
  "kitchen-utensil-tongs-closed": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", ...R.tongs, kg: R.tongs.mass }), { seed: 1 }),
    state: travelEndState("leftArm"),
    promises: [
      travelPromise("leftArm"), travelPromise("rightArm"),
      { name: "the closed tips meet", read: { type: "distance", from: { site: "rightTip" }, to: { site: "leftTip" }, along: "x" }, equals: 0, within: 1e-6 },
    ],
  },
  "kitchen-utensil-grater-without-finger-room": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", ...R.grater, kg: R.grater.mass, handleRise: 0.03, gripRoom: 0.035 }), { seed: 1 }),
    faults: "The fingers pass under the top handle.",
  },
  "kitchen-utensil-grater-openings-run-together": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", ...R.grater, kg: R.grater.mass, holeWidth: 0.03 }), { seed: 1 }),
    faults: "The openings stand apart across the face.",
  },
  "kitchen-utensil-pin-handle-thicker-than-barrel": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "rollingPin", ...R.rollingPin, kg: R.rollingPin.mass, handleDiameter: 0.07 }), { seed: 1 }),
    faults: "leftGrip reaches",
  },
  "kitchen-utensil-tongs-shorter-than-opening": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", ...R.tongs, kg: R.tongs.mass, armLength: 0.07 }), { seed: 1 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "kitchen-utensil-grater-openings-run-up": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", ...R.grater, kg: R.grater.mass, holeHeight: 0.04 }), { seed: 1 }),
    faults: "The openings stand apart up the face.",
  },
  "kitchen-utensil-peeler-blade-on-table": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "peeler", ...R.peeler, kg: R.peeler.mass, bladeDepth: 0.03 }), { seed: 1 }),
    faults: "blade reaches",
  },
  "kitchen-utensil-spatula-blade-thicker-than-handle": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula", ...R.spatula, kg: R.spatula.mass, bladeThickness: 0.02 }), { seed: 1 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "kitchen-utensil-whisk-loops-too-short": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "whisk", ...R.whisk, kg: R.whisk.mass, headLength: 0.03 }), { seed: 1 }),
    faults: "Each loop reaches at least the radius of its crown.",
  },
  "kitchen-utensil-whisk-loops-inside-handle": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "whisk", ...R.whisk, kg: R.whisk.mass, headWidth: 0.02 }), { seed: 1 }),
    promises: [MASS_PROMISE],
  },
  "kitchen-utensil-tongs-tips-inside-bend": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", ...R.tongs, kg: R.tongs.mass, openWidth: 0.015 }), { seed: 1 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "kitchen-utensil-tongs-bend-wider-than-the-opening": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", ...R.tongs, kg: R.tongs.mass, bendWidth: 0.09 }), { seed: 1 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "kitchen-utensil-spatula-wider-at-the-neck": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula", ...R.spatula, kg: R.spatula.mass, bladeRoot: 0.08 }), { seed: 1 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "kitchen-utensil-tongs-strip-fills-bend": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", ...R.tongs, kg: R.tongs.mass, armThickness: 0.01 }), { seed: 1 }),
    faults: "The strip bends round an open eye.",
  },
  "kitchen-utensil-rolling-pin-turning": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "rollingPin", ...R.rollingPin, kg: R.rollingPin.mass }), { seed: 1 }),
    state: { roll: 1080 },
    promises: [
      RESTING_PROMISE,
      { name: "the barrel turns past a whole turn", read: { type: "travel", joint: "roll" }, equals: 1080 },
      facingPromise("leftGrip", "y", 0), facingPromise("rightGrip", "y", 0), facingPromise("barrel", "y", 0),
    ],
  },
  "kitchen-utensil-peeler-small": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "peeler", handleLength: 0.1, handleDiameter: 0.018, headLength: 0.04, headWidth: 0.045, bladeDepth: 0.009, armDiameter: 0.005, bladeThickness: 0.001, slotWidth: 0.003, kg: 0.045 }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "headWidth", ["blade"]), spanPromise("z", "bladeThickness", ["blade"]), spanPromise("y", "bladeDepth", ["blade"]),
      { name: "the blade is open at its middle", read: { type: "crossings", from: { site: "bladeEdge", offset: { y: 0.01 } }, to: { site: "bladeEdge", offset: { y: -0.01 } }, parts: ["blade"] }, equals: 0 },
      { name: "the blade is steel beside its slot", read: { type: "crossings", from: { site: "bladeEdge", offset: { y: 0.01, z: 0.002 } }, to: { site: "bladeEdge", offset: { y: -0.01, z: 0.002 } }, parts: ["blade"] }, least: 1 },
    ],
  },
  "kitchen-utensil-grater-fine": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", width: 0.09, depth: 0.06, height: 0.18, wallThickness: 0.001, holeWidth: 0.007, holeHeight: 0.01, handleRise: 0.045, handleDiameter: 0.012, gripRoom: 0.03, toothRise: 0.003, columns: 5, rows: 8, kg: 0.22 }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "width", ["grateFace"]), spanPromise("y", "height", ["grateFace"]),
      { name: "five columns share the width", read: { type: "distance", from: { parts: ["tooth0-0"], align: { x: "min" } }, to: { parts: ["tooth4-0"], align: { x: "min" } }, along: "x" }, equals: 0.06, within: 1e-9 },
      { name: "eight openings share the height", read: { type: "distance", from: { parts: ["tooth0-0"], align: { y: "min" } }, to: { parts: ["tooth0-7"], align: { y: "min" } }, along: "y" }, equals: 0.14, within: 1e-9 },
      { name: "the teeth stand out by their own rise", read: { type: "distance", from: { site: "grateFace" }, to: { parts: ["tooth2-0"], align: { z: "max" } }, along: "z" }, least: 0.0025 },
    ],
  },
  "kitchen-utensil-rolling-pin-long": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "rollingPin", barrelLength: 0.38, barrelDiameter: 0.07, handleLength: 0.12, handleDiameter: 0.028, rodDiameter: 0.012, kg: 1.1 }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "barrelLength", ["barrel"]), spanPromise("y", "barrelDiameter", ["barrel"]), spanPromise("y", "rodDiameter", ["rod"]),
      { name: "the hands stand a barrel and a handle apart", read: { type: "distance", from: { site: "rightGrip" }, to: { site: "leftGrip" }, along: "x" }, equals: 0.5 },
    ],
  },
  "kitchen-utensil-spatula-four-slots": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula", handleLength: 0.12, handleWidth: 0.022, handleThickness: 0.014, neckLength: 0.05, bladeLength: 0.08, bladeWidth: 0.06, bladeThickness: 0.002, neckDiameter: 0.006, slotWidth: 0.005, slots: 4, kg: 0.06 }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("workingFace", "y", 0), spanPromise("x", "bladeWidth", ["blade"]), spanPromise("y", "bladeThickness", ["blade"]),
      { name: "steel stands between the two middle slots", read: { type: "crossings", from: { site: "workingFace", offset: { y: 0.01 } }, to: { site: "workingFace", offset: { y: -0.01 } }, parts: ["blade"] }, least: 1 },
      { name: "the slot beside it is open", read: { type: "crossings", from: { site: "workingFace", offset: { x: 0.006, y: 0.01 } }, to: { site: "workingFace", offset: { x: 0.006, y: -0.01 } }, parts: ["blade"] }, equals: 0 },
    ],
  },
  "kitchen-utensil-whisk-five-loops": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "whisk", handleLength: 0.1, handleDiameter: 0.02, headLength: 0.12, headWidth: 0.06, wireDiameter: 0.0018, loops: 5, kg: 0.07 }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "a wire of the odd loops lies on the table", read: { type: "extent", parts: TEN, along: "y", end: "min" }, most: 1e-3 },
      { name: "the crown points along the handle", read: { type: "angle", from: { site: "workingFace", axis: "y" }, to: { site: "grip", axis: "x" } }, equals: 0, within: 1e-5 },
    ],
  },
  "kitchen-utensil-tongs-long-closed": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", armLength: 0.3, armWidth: 0.022, armThickness: 0.002, openWidth: 0.1, tipLength: 0.03, tipThickness: 0.008, kg: 0.16 }), { seed: 1 }),
    state: travelEndState("leftArm"),
    promises: [
      travelPromise("leftArm"), travelPromise("rightArm"),
      { name: "the closed tips meet", read: { type: "distance", from: { site: "rightTip" }, to: { site: "leftTip" }, along: "x" }, equals: 0, within: 1e-6 },
    ],
  },
  "kitchen-utensil-tongs-long": {
    create: () => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", armLength: 0.3, armWidth: 0.022, armThickness: 0.002, openWidth: 0.1, tipLength: 0.03, tipThickness: 0.008, kg: 0.16 }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("z", "tipLength", ["tipLeft"]), spanPromise("x", "tipThickness", ["tipLeft"]),
      { name: "the tips stand open", read: { type: "size", site: "tips", of: "length" }, equals: { read: { type: "dimension", id: "openWidth" } } },
    ],
  },
  ...faultyCases((change: Readonly<{ armDiameter?: number; slotWidth?: number; slotLength?: number; bendPlace?: number }>) => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "peeler", ...R.peeler, kg: R.peeler.mass, ...change }), { seed: 1 }), {
    "kitchen-utensil-peeler-arms-thicker-than-handle": [{ armDiameter: 0.03 }, "armLeft reaches"],
    "kitchen-utensil-peeler-slot-takes-the-blade": [{ slotWidth: 0.009 }, "The slot leaves the blade its two edges."],
    "kitchen-utensil-peeler-slot-into-its-arms": [{ slotLength: 0.058 }, "The slot ends between the arms."],
    "kitchen-utensil-peeler-bend-past-the-blade": [{ bendPlace: 0.06 }, "The arms bend before the blade."],
  }),
  ...faultyCases((change: Readonly<{ gripRoom?: number; columns?: number }>) => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "grater", ...R.grater, kg: R.grater.mass, ...change }), { seed: 1 }), {
    "kitchen-utensil-grater-for-thicker-fingers": [{ gripRoom: 0.045 }, "The fingers pass under the top handle."],
    "kitchen-utensil-grater-too-many-columns": [{ columns: 9 }, "The openings stand apart across the face."],
  }),
  ...faultyCases((change: Readonly<{ rodDiameter?: number }>) => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "rollingPin", ...R.rollingPin, kg: R.rollingPin.mass, ...change }), { seed: 1 }), {
    "kitchen-utensil-pin-rod-wider-than-its-handles": [{ rodDiameter: 0.02 }, "end of rod"],
  }),
  ...faultyCases((change: Readonly<{ slotWidth?: number; neckDiameter?: number; slotLength?: number; shoulderLength?: number }>) => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "spatula", ...R.spatula, kg: R.spatula.mass, ...change }), { seed: 1 }), {
    "kitchen-utensil-spatula-slots-run-together": [{ slotWidth: 0.02 }, "The slots leave steel between them."],
    "kitchen-utensil-spatula-neck-thicker-than-handle": [{ neckDiameter: 0.02 }, "neck reaches"],
    "kitchen-utensil-spatula-slots-past-the-blade": [{ slotLength: 0.11 }, "The slots end within the blade."],
    "kitchen-utensil-spatula-all-shoulder": [{ shoulderLength: 0.11 }, "The blade reaches its width before its end."],
  }),
  ...faultyCases((change: Readonly<{ rootWidth?: number }>) => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "whisk", ...R.whisk, kg: R.whisk.mass, ...change }), { seed: 1 }), {
    "kitchen-utensil-whisk-wires-outside-the-handle": [{ rootWidth: 0.03 }, "The wires end within the handle."],
  }),
  ...faultyCases((change: Readonly<{ tipLength?: number; tipThickness?: number; tipHeight?: number }>) => asPartCase("case", AutoMovieArchetypeKitchenUtensil.part({ kind: "tongs", ...R.tongs, kg: R.tongs.mass, ...change }), { seed: 1 }), {
    "kitchen-utensil-tongs-tips-longer-than-arms": [{ tipLength: 0.3 }, "Each tip ends an arm that is longer than itself."],
    "kitchen-utensil-tongs-tips-fill-the-opening": [{ tipThickness: 0.09 }, "The open tips leave room for food."],
    "kitchen-utensil-tongs-tips-higher-than-the-strip": [{ tipHeight: 0.03 }, "tipLeft reaches"],
  }),
};
