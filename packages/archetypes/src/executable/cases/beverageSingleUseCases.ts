import { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { refusalCases } from "./internal/refusalCases";
const R = AutoMovieArchetypeBeverageSingleUse.REFERENCE;

/** What a drinker needs of a takeaway cup and a can. */
export const beverageSingleUseCases: Readonly<Record<string, IArchetypeCase>> = {
  "beverage-single-use-cup": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 15, column: 19 }, kind: "takeawayCup", ...R.takeawayCup }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("lip", "y", 0), facingPromise("lidRim", "y", 0),
      { name: "the drink runs from the cup through the spout", read: { type: "crossings", from: { site: "lip", offset: { y: -0.03 } }, to: { site: "lip", offset: { y: 0.01 } } }, equals: 0 },
      { name: "the cup is closed at its foot", read: { type: "crossings", from: { site: "body" }, to: { at: { y: -0.01 } } }, least: 1 },
      { name: "the lid is closed without a straw", read: { type: "crossings", from: { site: "body" }, to: { site: "lidRim", offset: { y: 0.01 } } }, least: 1 },
      { name: "the lid grips over the rim", read: { type: "distance", from: { parts: ["lidSkirt"], align: { y: "min" } }, to: { parts: ["wall"], align: { y: "max" } }, along: "y" }, least: 0.002 },
    ],
  },
  "beverage-single-use-cup-with-straw": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 25, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, straw: { length: 0.2, diameter: 0.006 } }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "strawLength", ["straw"]), facingPromise("strawTip", "y", 0),
      { name: "the straw is open from end to end", read: { type: "crossings", from: { site: "strawTip", offset: { y: 0.01 } }, to: { site: "strawTip", offset: { y: -0.19 } } }, equals: 0 },
      { name: "the straw stands above the spout", read: { type: "distance", from: { site: "lip" }, to: { site: "strawTip" }, along: "y" }, least: 0.02 },
    ],
  },
  "beverage-single-use-can-sealed": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 33, column: 19 }, kind: "beverageCan", ...R.beverageCan }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("x", "diameter"), spanPromise("y", "height"), facingPromise("lip", "y", 0), facingPromise("tabEdge", "z", 180),
      { name: "the opening is shut", read: { type: "crossings", from: { at: { y: 0.06, z: 0.015 } }, to: { at: { y: 0.13, z: 0.015 } } }, least: 1 },
      { name: "the can is hollow", read: { type: "crossings", from: { at: { y: 0.01 } }, to: { at: { y: 0.11 } } }, equals: 0 },
    ],
  },
  "beverage-single-use-can-open": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 41, column: 19 }, kind: "beverageCan", ...R.beverageCan }, 1),
    state: travelEndState("pullTab"),
    promises: [
      travelPromise("pullTab"), travelPromise("mouthFlap"),
      { name: "the drink runs out through the opening", read: { type: "crossings", from: { at: { y: 0.06, z: 0.015 } }, to: { at: { y: 0.13, z: 0.015 } } }, equals: 0 },
      { name: "the flap hangs straight down from the opening's edge", read: { type: "travel", joint: "mouthFlap" }, equals: 90, within: 1e-9 },
      { name: "the rivet still holds its plate on the lid", read: { type: "distance", from: { parts: ["lid"], align: { y: "max" } }, to: { parts: ["rivetPlate"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-9 },
      { name: "the tab's finger end stands off the lid", read: { type: "distance", from: { parts: ["lid"], align: { y: "max" } }, to: { site: "tabEdge" }, along: "y" }, least: 0.01 },
    ],
  },
  "beverage-single-use-can-neck-wider-than-body": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 50, column: 19 }, kind: "beverageCan", ...R.beverageCan, neckDiameter: 0.066, diameter: 0.06 }, 1),
    refused: "The neck is no wider than the can.",
  },
  "beverage-single-use-straw-shorter-than-cup": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 54, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, straw: { length: 0.1, diameter: 0.006 } }, 1),
    refused: "Lips close round the straw above the lid.",
  },
  "beverage-single-use-sleeve-over-lid": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 58, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, sleeveHeight: 0.09 }, 1),
    refused: "The sleeve ends below the lid's skirt.",
  },
  "beverage-single-use-straw-into-spout": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 62, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, straw: { length: 0.2, diameter: 0.08 } }, 1),
    refused: "The straw's hole lies clear of the spout.",
  },
  ...refusalCases((change: Partial<typeof R.takeawayCup>) =>
    AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 66, column: 5 }, kind: "takeawayCup", ...R.takeawayCup, ...change }, 1), {
    "beverage-single-use-cup-rim-inside-wall": [{ rimDiameter: 0.05 }, "The wall widens up to the rim."],
    "beverage-single-use-cup-narrow-above-sleeve": [{ upperDiameter: 0.04 }, "The wall widens through the sleeve."],
    "beverage-single-use-cup-narrow-below-sleeve": [{ lowerDiameter: 0.03 }, "The wall widens from the base to the sleeve."],
    "beverage-single-use-cup-sleeve-in-floor": [{ sleeveBase: 0.0001 }, "The sleeve starts above the cup's floor."],
    "beverage-single-use-cup-all-wall": [{ wallThickness: 0.03 }, "The base is wider than its two walls."],
    "beverage-single-use-cup-lid-plate-in-rim": [{ wallThickness: 0.03 }, "The lid's plate lies above the rim."],
    "beverage-single-use-cup-spout-past-middle": [{ sipDiameter: 0.03 }, "The drinking spout stands on the lid ahead of its middle."],
  }),
  ...refusalCases((change: Partial<typeof R.beverageCan>) =>
    AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 76, column: 5 }, kind: "beverageCan", ...R.beverageCan, ...change }, 1), {
    "beverage-single-use-can-all-taper": [{ shoulderHeight: 0.1 }, "The can's two tapers and its recess fit in its height."],
    "beverage-single-use-can-tab-past-rim": [{ tabLength: 0.05 }, "The tab lies on the lid inside the rim."],
    "beverage-single-use-can-tab-over-rivet": [{ tabWidth: 0.05 }, "The finger hole lies clear of the rivet."],
    "beverage-single-use-can-tab-short-of-opening": [{ tabWidth: 0.002 }, "The tab's nose reaches over the edge of the opening."],
  }),
};
