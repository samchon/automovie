import { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";
import { refusalCases } from "./internal/refusalCases";

const R = AutoMovieArchetypeBarHospitality.REFERENCE;

const AT = { file: "src/executable/cases/barHospitalityCases.ts", line: 13, column: 12 };

/** A wide machine of an author's own sizes and build, without a tamper. */
function largeMachine() {
  return AutoMovieArchetypeBarHospitality.create({
    location: AT, kind: "espressoMachine",
    width: 0.6, depth: 0.5, height: 0.5, plinthHeight: 0.08, columnDepth: 0.2, headHeight: 0.14,
    groupDiameter: 0.09, groupDrop: 0.04, basketHeight: 0.04, handleLength: 0.19, handleDiameter: 0.03,
    trayDepth: 0.25, trayHeight: 0.025, wandDiameter: 0.014, wandLength: 0.18,
    buttonDiameter: 0.03, buttonTravel: 0.005, mass: 30,
    build: { portafilterTurn: 60, wandSwing: 45, wandPlace: 0.4, trayWidth: 0.9, cupRoom: 0.12 },
  }, 1);
}

/** What a bartender and a barista need of their tools. */
export const barHospitalityCases: Readonly<Record<string, IArchetypeCase>> = {
  "bar-hospitality-shaker": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 15, column: 19 }, kind: "cocktailShaker", ...R.cocktailShaker }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "tinHeight", ["tin"]), facingPromise("pourMouth", "y", 0), facingPromise("strainerTop", "y", 0),
      { name: "the tin is closed at its foot", read: { type: "crossings", from: { site: "tinGrip" }, to: { at: { y: -0.01 } } }, least: 1 },
      { name: "the drink runs from the tin out through the strainer", read: { type: "crossings", from: { site: "tinGrip" }, to: { site: "pourMouth", offset: { y: 0.1 } } }, equals: 0 },
      { name: "the cap's seat lies at the foot of the neck", read: { type: "distance", from: { site: "capSeat" }, to: { parts: ["neck"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-9 },
    ],
  },
  "bar-hospitality-shaker-cap": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 24, column: 19 }, kind: "shakerCap", ...R.shakerCap }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "capHeight", ["wall"]), facingPromise("seat", "y", 0), facingPromise("grip", "z", 0),
      { name: "the neck fits in the cap", read: { type: "crossings", from: { site: "seat", offset: { y: -0.001 } }, to: { site: "seat", offset: { y: R.shakerCap.neckHeight } } }, equals: 0 },
      { name: "the cap is closed over the neck", read: { type: "crossings", from: { site: "seat" }, to: { site: "seat", offset: { y: 0.05 } } }, least: 1 },
    ],
  },
  "bar-hospitality-espresso": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 32, column: 19 }, kind: "espressoMachine", ...R.espressoMachine }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "width"), spanPromise("z", "depth", ["head"]),
      facingPromise("cupTray", "y", 0), facingPromise("groupHead", "y", 180), facingPromise("portafilterGrip", "y", 0), facingPromise("brewButton", "z", 0),
      { name: "a cup stands under the spouts", read: { type: "distance", from: { site: "cupTray" }, to: { parts: ["spoutLeft"], align: { y: "min" } }, along: "y" }, least: 0.07 },
      { name: "the basket holds coffee under the group", read: { type: "crossings", from: { site: "groupHead", offset: { y: 0.001 } }, to: { site: "groupHead", offset: { y: 0.018 } } }, equals: 0 },
      { name: "the locked handle points to the front", read: { type: "angle", from: { site: "portafilterGrip", axis: "x" }, to: "z" }, equals: 0, within: 1e-6 },
      { name: "the wand hangs above the tray", read: { type: "distance", from: { site: "cupTray" }, to: { parts: ["wand"], align: { y: "min" } }, along: "y" }, least: 0 },
    ],
  },
  "bar-hospitality-espresso-unlocked": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 43, column: 19 }, kind: "espressoMachine", ...R.espressoMachine }, 1),
    state: { portafilter: 45, steamWand: 60, brewButton: R.espressoMachine.buttonTravel, tamperLift: R.espressoMachine.tamperHeight },
    promises: [
      travelPromise("portafilter"), travelPromise("steamWand"), travelPromise("brewButton"), travelPromise("tamperLift"),
      { name: "the freed handle points toward the wand's side", read: { type: "angle", from: { site: "portafilterGrip", axis: "x" }, to: "x" }, equals: 135, within: 1e-6 },
      { name: "the raised wand stays under the head", read: { type: "distance", from: { parts: ["wand"], align: { y: "max" } }, to: { parts: ["head"], align: { y: "min" } }, along: "y" }, least: 0 },
    ],
  },
  "bar-hospitality-tamper": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: AT, kind: "tamper", ...R.tamper }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "tamperHeight"), spanPromise("x", "tamperDiameter", ["tamperFace"]),
      facingPromise("seat", "y", 180), facingPromise("tamper", "z", 0),
    ],
  },
  "bar-hospitality-tamper-of-its-own-sizes": {
    create: () => AutoMovieArchetypeBarHospitality.create({
      location: AT, kind: "tamper", tamperDiameter: 0.0535, tamperHeight: 0.095, mass: 0.35,
      build: { tamperFace: 0.4, tamperKnob: [[0, 0.5], [0.6, 0.5], [1, 0.8]] },
    }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "tamperHeight"), spanPromise("x", "tamperDiameter", ["tamperFace"]),
      { name: "the face is as high as stated", read: { type: "extent", parts: ["tamperFace"], along: "y" }, equals: 0.4 * 0.095, within: 1e-9 },
    ],
  },
  "bar-hospitality-shaker-of-its-own-sizes": {
    create: () => AutoMovieArchetypeBarHospitality.create({
      location: AT, kind: "cocktailShaker",
      baseDiameter: 0.08, tinDiameter: 0.095, tinHeight: 0.17, wallThickness: 0.0012, neckDiameter: 0.05,
      shoulderHeight: 0.05, neckHeight: 0.025, mass: 0.35,
      build: { shoulderTurn: 0.4, holeRows: [-0.6, -0.2, 0.2, 0.6], hole: 0.08 },
    }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "tinHeight", ["tin"]),
      { name: "the plate is closed in its middle, between its rows", read: { type: "crossings", from: { site: "tinGrip" }, to: { site: "pourMouth", offset: { y: 0.1 } } }, least: 1 },
      { name: "the cap's seat lies at the foot of the neck", read: { type: "distance", from: { site: "capSeat" }, to: { parts: ["neck"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-9 },
    ],
  },
  "bar-hospitality-shaker-cap-of-its-own-sizes": {
    create: () => AutoMovieArchetypeBarHospitality.create({
      location: AT, kind: "shakerCap", wallThickness: 0.0012, neckDiameter: 0.05, neckHeight: 0.025, capHeight: 0.05, mass: 0.06,
      build: { straight: 0.6, crown: 0.5 },
    }, 1),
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
      { name: "a cup stands under the spouts", read: { type: "distance", from: { site: "cupTray" }, to: { parts: ["spoutLeft"], align: { y: "min" } }, along: "y" }, least: 0.12 },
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
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 53, column: 19 }, kind: "shakerCap", ...R.shakerCap, capHeight: 0.01 }, 1),
    refused: "The cap's straight wall covers the neck.",
  },
  "bar-hospitality-neck-wider-than-tin": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 56, column: 19 }, kind: "cocktailShaker", ...R.cocktailShaker, neckDiameter: 0.1 }, 1),
    refused: "The strainer narrows to its neck.",
  },
  "bar-hospitality-no-room-for-a-cup": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 60, column: 19 }, kind: "espressoMachine", ...R.espressoMachine, groupDrop: 0.13 }, 1),
    refused: true,
  },
  "bar-hospitality-tray-into-column": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: AT, kind: "espressoMachine", ...R.espressoMachine, trayDepth: 0.3 }, 1),
    refused: true,
  },
  "bar-hospitality-wand-into-tray": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: AT, kind: "espressoMachine", ...R.espressoMachine, wandLength: 0.3 }, 1),
    refused: true,
  },
  "bar-hospitality-wand-inside-group": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: AT, kind: "espressoMachine", ...R.espressoMachine, build: { wandPlace: 0.1 } }, 1),
    refused: true,
  },
  "bar-hospitality-handle-too-short": {
    create: () => AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 64, column: 19 }, kind: "espressoMachine", ...R.espressoMachine, handleLength: 0.12 }, 1),
    refused: "A whole hand fits on the handle in front of the group.",
  },
  ...refusalCases((change: Partial<typeof R.cocktailShaker>) =>
    AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 68, column: 5 }, kind: "cocktailShaker", ...R.cocktailShaker, ...change }, 1), {
    "bar-hospitality-tin-without-hollow": [{ baseDiameter: 0.003 }, "The tin is hollow down to its floor."],
    "bar-hospitality-neck-without-mouth": [{ neckDiameter: 0.003 }, "The drink pours through the neck."],
  }),
  ...refusalCases((change: Partial<typeof R.espressoMachine>) =>
    AutoMovieArchetypeBarHospitality.create({ location: { file: "src/executable/cases/barHospitalityCases.ts", line: 73, column: 5 }, kind: "espressoMachine", ...R.espressoMachine, ...change }, 1), {
    "bar-hospitality-button-taller-than-head": [{ buttonDiameter: 0.12 }, "The button lies on the head's front."],
  }),
};
