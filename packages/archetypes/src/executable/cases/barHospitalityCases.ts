import { BAR_HOSPITALITY_BUILD } from "../../internal/bar-hospitality/BAR_HOSPITALITY_BUILD";
import { AutoMovieArchetypeBarHospitality } from "../../templates/props/AutoMovieArchetypeBarHospitality";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";
import { faultyCases } from "./internal/faultyCases";
import { asPartCase } from "./internal/asPartCase";

const R = AutoMovieArchetypeBarHospitality.REFERENCE;

/** A wide machine of an author's own sizes and build, without a tamper. */
function largeMachine() {
  return asPartCase("case", AutoMovieArchetypeBarHospitality.part({
    kind: "espressoMachine",
    width: 0.6, depth: 0.5, height: 0.5, plinthHeight: 0.08, columnDepth: 0.2, headHeight: 0.14,
    groupDiameter: 0.09, groupDrop: 0.04, basketHeight: 0.04, handleLength: 0.19, handleDiameter: 0.03,
    trayDepth: 0.25, trayHeight: 0.025, wandDiameter: 0.014, wandLength: 0.18,
    buttonDiameter: 0.03, buttonTravel: 0.005, kg: 30,
    build: { portafilterTurn: 60, wandSwing: 45, wandPlace: 0.4, trayWidth: 0.9, cupRoom: 0.12 },
  }), { seed: 1 });
}

/** What a bartender and a barista need of their tools. */
export const barHospitalityCases: Readonly<Record<string, IArchetypeCase>> = {
  "bar-hospitality-shaker": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "cocktailShaker", ...R.cocktailShaker, kg: R.cocktailShaker.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "tinHeight", ["tin"]), facingPromise("mouth", "y", 0), facingPromise("strainerTop", "y", 0),
      { name: "the tin is closed at its foot", read: { type: "crossings", from: { site: "tinGrip" }, to: { at: { y: -0.01 } } }, least: 1 },
      { name: "the drink runs from the tin out through the strainer", read: { type: "crossings", from: { site: "tinGrip" }, to: { site: "mouth", offset: { y: 0.1 } } }, equals: 0 },
      { name: "the cap's seat lies at the foot of the neck", read: { type: "distance", from: { site: "capSeat" }, to: { parts: ["neck"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-9 },
    ],
  },
  "bar-hospitality-shaker-cap": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "shakerCap", ...R.shakerCap, kg: R.shakerCap.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "capHeight", ["wall"]), facingPromise("seat", "y", 0), facingPromise("grip", "z", 0),
      { name: "the neck fits in the cap", read: { type: "crossings", from: { site: "seat", offset: { y: -0.001 } }, to: { site: "seat", offset: { y: R.shakerCap.neckHeight } } }, equals: 0 },
      { name: "the cap is closed over the neck", read: { type: "crossings", from: { site: "seat" }, to: { site: "seat", offset: { y: 0.05 } } }, least: 1 },
    ],
  },
  "bar-hospitality-espresso": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", ...R.espressoMachine, kg: R.espressoMachine.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "width"), spanPromise("z", "depth", ["head"]),
      facingPromise("cupTop", "y", 0), facingPromise("groupHead", "y", 180), facingPromise("portafilterGrip", "y", 0), facingPromise("brewButton", "z", 0),
      { name: "a cup stands under the spouts", read: { type: "distance", from: { site: "cupTop" }, to: { parts: ["spoutLeft"], align: { y: "min" } }, along: "y" }, least: BAR_HOSPITALITY_BUILD.espressoMachine.cupRoom },
      { name: "the basket holds coffee under the group", read: { type: "crossings", from: { site: "groupHead", offset: { y: 0.001 } }, to: { site: "groupHead", offset: { y: 0.018 } } }, equals: 0 },
      { name: "the locked handle points to the front", read: { type: "angle", from: { site: "portafilterGrip", axis: "x" }, to: "z" }, equals: 0, within: 1e-6 },
      { name: "the wand hangs above the tray", read: { type: "distance", from: { site: "cupTop" }, to: { parts: ["wand"], align: { y: "min" } }, along: "y" }, least: 0 },
    ],
  },
  "bar-hospitality-espresso-unlocked": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", ...R.espressoMachine, kg: R.espressoMachine.mass }), { seed: 1 }),
    state: { portafilter: 45, steamWand: 60, brewButton: R.espressoMachine.buttonTravel, tamperLift: R.espressoMachine.tamperHeight },
    promises: [
      travelPromise("portafilter"), travelPromise("steamWand"), travelPromise("brewButton"), travelPromise("tamperLift"),
      { name: "the freed handle points toward the wand's side", read: { type: "angle", from: { site: "portafilterGrip", axis: "x" }, to: "x" }, equals: 135, within: 1e-6 },
      { name: "the raised wand stays under the head", read: { type: "distance", from: { parts: ["wand"], align: { y: "max" } }, to: { parts: ["head"], align: { y: "min" } }, along: "y" }, least: 0 },
    ],
  },
  "bar-hospitality-tamper": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "tamper", ...R.tamper, kg: R.tamper.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "tamperHeight"), spanPromise("x", "tamperDiameter", ["tamperFace"]),
      facingPromise("seat", "y", 180), facingPromise("tamper", "z", 0),
    ],
  },
  "bar-hospitality-tamper-of-its-own-sizes": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({
      kind: "tamper", tamperDiameter: 0.0535, tamperHeight: 0.095, kg: 0.35,
      build: { tamperFace: 0.4, tamperKnob: [[0, 0.5], [0.6, 0.5], [1, 0.8]] },
    }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "tamperHeight"), spanPromise("x", "tamperDiameter", ["tamperFace"]),
      { name: "the face is as high as stated", read: { type: "extent", parts: ["tamperFace"], along: "y" }, equals: 0.4 * 0.095, within: 1e-9 },
    ],
  },
  "bar-hospitality-shaker-of-its-own-sizes": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({
      kind: "cocktailShaker",
      baseDiameter: 0.08, tinDiameter: 0.095, tinHeight: 0.17, wallThickness: 0.0012, neckDiameter: 0.05,
      shoulderHeight: 0.05, neckHeight: 0.025, kg: 0.35,
      build: { shoulderTurn: 0.4, holeRows: [-0.6, -0.2, 0.2, 0.6], hole: 0.08 },
    }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "tinHeight", ["tin"]),
      { name: "the plate is closed in its middle, between its rows", read: { type: "crossings", from: { site: "tinGrip" }, to: { site: "mouth", offset: { y: 0.1 } } }, least: 1 },
      { name: "the cap's seat lies at the foot of the neck", read: { type: "distance", from: { site: "capSeat" }, to: { parts: ["neck"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-9 },
    ],
  },
  "bar-hospitality-shaker-cap-of-its-own-sizes": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({
      kind: "shakerCap", wallThickness: 0.0012, neckDiameter: 0.05, neckHeight: 0.025, capHeight: 0.05, kg: 0.06,
      build: { straight: 0.6, crown: 0.5 },
    }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "capHeight", ["wall"]),
      { name: "the neck fits in the cap", read: { type: "crossings", from: { site: "seat", offset: { y: -0.001 } }, to: { site: "seat", offset: { y: 0.025 } } }, equals: 0 },
      { name: "the top is as narrow as stated", read: { type: "extent", parts: ["top"], along: "x" }, equals: 0.5 * (0.05 + 2 * 0.0012), within: 1e-9 },
    ],
  },
  "bar-hospitality-espresso-of-its-own-sizes": {
    create: () => largeMachine(),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "width"), spanPromise("y", "height"), spanPromise("z", "depth", ["head"]),
      { name: "a cup stands under the spouts", read: { type: "distance", from: { site: "cupTop" }, to: { parts: ["spoutLeft"], align: { y: "min" } }, along: "y" }, least: 0.12 },
      { name: "the wand hangs beside the portafilter", read: { type: "gap", from: ["wand"], to: ["basketWall"] }, least: 0.05 },
    ],
  },
  "bar-hospitality-espresso-of-its-own-sizes-unlocked": {
    create: () => largeMachine(),
    state: { portafilter: 60, steamWand: 45 },
    promises: [
      travelPromise("portafilter"), travelPromise("steamWand"),
      { name: "the freed handle has turned as far as stated", read: { type: "angle", from: { site: "portafilterGrip", axis: "x" }, to: "x" }, equals: 150, within: 1e-6 },
      { name: "the raised wand stays under the head", read: { type: "distance", from: { parts: ["wand"], align: { y: "max" } }, to: { parts: ["head"], align: { y: "min" } }, along: "y" }, least: 0 },
    ],
  },
  "bar-hospitality-cap-shorter-than-neck": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "shakerCap", ...R.shakerCap, kg: R.shakerCap.mass, capHeight: 0.01 }), { seed: 1 }),
    faults: "The cap's straight wall covers the neck.",
  },
  "bar-hospitality-neck-wider-than-tin": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "cocktailShaker", ...R.cocktailShaker, kg: R.cocktailShaker.mass, neckDiameter: 0.1 }), { seed: 1 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "bar-hospitality-no-room-for-a-cup": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", ...R.espressoMachine, kg: R.espressoMachine.mass, groupDrop: 0.13 }), { seed: 1 }),
    faults: true,
  },
  "bar-hospitality-tray-into-column": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", ...R.espressoMachine, kg: R.espressoMachine.mass, trayDepth: 0.3 }), { seed: 1 }),
    faults: true,
  },
  "bar-hospitality-wand-into-tray": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", ...R.espressoMachine, kg: R.espressoMachine.mass, wandLength: 0.3 }), { seed: 1 }),
    faults: true,
  },
  "bar-hospitality-wand-inside-group": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", ...R.espressoMachine, kg: R.espressoMachine.mass, build: { wandPlace: 0.1 } }), { seed: 1 }),
    faults: true,
  },
  "bar-hospitality-handle-too-short": {
    create: () => asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", ...R.espressoMachine, kg: R.espressoMachine.mass, handleLength: 0.12, build: { gripRoom: 0.1 } }), { seed: 1 }),
    faults: "A whole hand fits on the handle in front of the group.",
  },
  ...faultyCases((change: Partial<typeof R.cocktailShaker>) =>
    asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "cocktailShaker", ...R.cocktailShaker, ...change, kg: change.mass ?? R.cocktailShaker.mass }), { seed: 1 }), {
    "bar-hospitality-tin-without-hollow": [{ baseDiameter: 1.5 * R.cocktailShaker.wallThickness }, "The tin is hollow down to its floor."],
    "bar-hospitality-neck-without-mouth": [{ neckDiameter: 1.5 * R.cocktailShaker.wallThickness }, "The drink pours through the neck."],
  }),
  ...faultyCases((change: Partial<typeof R.espressoMachine>) =>
    asPartCase("case", AutoMovieArchetypeBarHospitality.part({ kind: "espressoMachine", ...R.espressoMachine, ...change, kg: change.mass ?? R.espressoMachine.mass }), { seed: 1 }), {
    "bar-hospitality-button-taller-than-head": [{ buttonDiameter: 0.12 }, "The button lies on the head's front."],
  }),
};
