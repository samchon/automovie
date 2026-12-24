import { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { faultyCases } from "./internal/faultyCases";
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
    state: travelEndState({ pullTab: "travel", mouthFlap: "travel" }),
    promises: [
      travelPromise("pullTab"), travelPromise("mouthFlap"),
      { name: "the drink runs out through the opening", read: { type: "crossings", from: { at: { y: 0.06, z: 0.015 } }, to: { at: { y: 0.13, z: 0.015 } } }, equals: 0 },
      { name: "the flap hangs straight down from the opening's edge", read: { type: "travel", joint: "mouthFlap" }, equals: 90, within: 1e-9 },
      { name: "the rivet still holds its plate on the lid", read: { type: "distance", from: { parts: ["lid"], align: { y: "max" } }, to: { parts: ["rivetPlate"], align: { y: "min" } }, along: "y" }, equals: 0, within: 1e-9 },
      { name: "the tab's finger end stands off the lid", read: { type: "distance", from: { parts: ["lid"], align: { y: "max" } }, to: { site: "tabEdge" }, along: "y" }, least: 0.01 },
    ],
  },
  "beverage-single-use-open-cup": {
    create: () => {
      const { lidHeight: _lid, sipDiameter: _sip, ...cup } = R.takeawayCup;
      return AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 15, column: 19 }, kind: "takeawayCup", lid: false, ...cup });
    },
    promises: [
      RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "height"), facingPromise("lip", "y", 0),
      { name: "a drink falls into the cup", read: { type: "crossings", from: { site: "opening", offset: { y: 0.05 } }, to: { site: "opening", offset: { y: -0.1 } } }, equals: 0 },
      { name: "the mouth drinks from the rim", read: { type: "distance", from: { site: "lip" }, to: { parts: ["wall"], align: { y: "max" } }, along: "y" }, equals: 0, within: 1e-9 },
    ],
  },
  "beverage-single-use-lid": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 15, column: 19 }, kind: "takeawayLid", ...R.takeawayLid, strawDiameter: 0.006, build: { skirt: 0.5 } }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE, facingPromise("lip", "y", 0),
      { name: "the skirt covers the author's share of the lid's height", read: { type: "extent", parts: ["lidSkirt"], along: "y" }, equals: 0.006, within: 1e-9 },
      { name: "the skirt fits round the rim of its cup", read: { type: "size", site: "body", of: "aperture" }, equals: 0.09 + 2 * 0.0012, within: 1e-9 },
      { name: "a straw goes through the middle", read: { type: "crossings", from: { site: "lidRim", offset: { y: 0.02 } }, to: { site: "lidRim", offset: { y: -0.02 } } }, equals: 0 },
    ],
  },
  "beverage-single-use-tall-cup": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 15, column: 19 }, kind: "takeawayCup", rimDiameter: 0.09, upperDiameter: 0.08, lowerDiameter: 0.066, baseDiameter: 0.06, height: 0.16, wallThickness: 0.0015, sleeveBase: 0.045, sleeveHeight: 0.065, sleeveThickness: 0.003, lidHeight: 0.016, sipDiameter: 0.01, mass: 0.026, build: { skirt: 0.3, spout: 0.6 } }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      { name: "the rim stands at the author's height", read: { type: "distance", from: { at: {} }, to: { parts: ["wall"], align: { y: "max" } }, along: "y" }, equals: 0.16, within: 1e-9 },
      { name: "the spout rises the author's share above the lid", read: { type: "distance", from: { site: "lidRim" }, to: { site: "lip" }, along: "y" }, equals: 0.6 * 0.016, within: 1e-9 },
    ],
  },
  "beverage-single-use-slim-can-open": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 33, column: 19 }, kind: "beverageCan", diameter: 0.057, neckDiameter: 0.053, height: 0.146, shoulderHeight: 0.006, recessDepth: 0.005, wallThickness: 0.001, tabLength: 0.021, tabWidth: 0.012, tabThickness: 0.001, mass: 0.012, build: { mouth: { centre: 0.55, across: 0.36, along: 0.33 }, lift: 50, fold: 80 } }),
    state: travelEndState({ pullTab: "travel", mouthFlap: "travel" }),
    promises: [
      MASS_PROMISE, travelPromise("pullTab"), spanPromise("x", "diameter"),
      { name: "the flap folds as far as its author says", read: { type: "travel", joint: "mouthFlap" }, equals: 80, within: 1e-9 },
      { name: "the drink runs out through the author's opening", read: { type: "crossings", from: { at: { y: 0.09, z: 0.016 } }, to: { at: { y: 0.16, z: 0.016 } } }, equals: 0 },
    ],
  },
  "beverage-single-use-can-neck-wider-than-body": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 50, column: 19 }, kind: "beverageCan", ...R.beverageCan, neckDiameter: 0.066, diameter: 0.06 }, 1),
    faults: "The neck is no wider than the can.",
  },
  "beverage-single-use-straw-shorter-than-cup": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 54, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, straw: { length: 0.1, diameter: 0.006 } }, 1),
    faults: "Lips close round the straw above the lid.",
  },
  "beverage-single-use-sleeve-over-lid": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 58, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, sleeveHeight: 0.09 }, 1),
    faults: "The sleeve ends below the lid's skirt.",
  },
  "beverage-single-use-straw-into-spout": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 62, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, straw: { length: 0.2, diameter: 0.08 } }, 1),
    faults: "The straw's hole lies clear of the spout.",
  },
  ...faultyCases((change: Partial<typeof R.takeawayCup>) =>
    AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 66, column: 5 }, kind: "takeawayCup", ...R.takeawayCup, ...change }, 1), {
    "beverage-single-use-cup-rim-inside-wall": [{ rimDiameter: 0.05 }, "The wall widens up to the rim."],
    "beverage-single-use-cup-narrow-above-sleeve": [{ upperDiameter: 0.04 }, "The wall widens through the sleeve."],
    "beverage-single-use-cup-narrow-below-sleeve": [{ lowerDiameter: 0.03 }, "The wall widens from the base to the sleeve."],
    "beverage-single-use-cup-sleeve-in-floor": [{ sleeveBase: 0.0001 }, "The sleeve starts above the cup's floor."],
    "beverage-single-use-cup-all-wall": [{ wallThickness: 0.03 }, "The base is wider than its two walls."],
    "beverage-single-use-cup-lid-plate-in-rim": [{ wallThickness: 0.03 }, "The lid's plate lies above the rim."],
    "beverage-single-use-cup-spout-past-middle": [{ sipDiameter: 0.03 }, "The drinking spout stands on the lid ahead of its middle."],
  }),
  ...faultyCases((change: Partial<typeof R.beverageCan>) =>
    AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 76, column: 5 }, kind: "beverageCan", ...R.beverageCan, ...change }, 1), {
    "beverage-single-use-can-all-taper": [{ shoulderHeight: 0.1 }, "The can's two tapers and its recess fit in its height."],
    "beverage-single-use-can-tab-past-rim": [{ tabLength: 0.05 }, "The tab lies on the lid inside the rim."],
    "beverage-single-use-can-tab-over-rivet": [{ tabWidth: 0.05 }, "The finger hole lies clear of the rivet."],
    "beverage-single-use-can-tab-short-of-opening": [{ tabWidth: 0.002 }, "The tab's nose reaches over the edge of the opening."],
  }),
};
