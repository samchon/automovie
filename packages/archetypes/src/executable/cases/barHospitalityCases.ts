import { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";
import { refusalCases } from "./internal/refusalCases";

const R = AutoMovieArchetypeBarHospitality.REFERENCE;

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
    refused: "A cup fits under the portafilter.",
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
    "bar-hospitality-tray-into-column": [{ trayDepth: 0.3 }, "The tray lies in front of the column."],
    "bar-hospitality-wand-into-tray": [{ wandLength: 0.3 }, "The hanging wand ends above the tray."],
    "bar-hospitality-wand-inside-group": [{ groupDiameter: 0.25 }, "The wand hangs beside the group."],
    "bar-hospitality-button-taller-than-head": [{ buttonDiameter: 0.12 }, "The button lies on the head's front."],
  }),
};
