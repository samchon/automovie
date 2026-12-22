import { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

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
      { name: "the tab's finger end stands off the lid", read: { type: "distance", from: { parts: ["lid"], align: { y: "max" } }, to: { site: "tabEdge" }, along: "y" }, least: 0.01 },
    ],
  },
  "beverage-single-use-can-neck-wider-than-body": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 50, column: 19 }, kind: "beverageCan", ...R.beverageCan, neckDiameter: 0.066, diameter: 0.06 }, 1),
    refused: true,
  },
  "beverage-single-use-straw-shorter-than-cup": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 54, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, straw: { length: 0.1, diameter: 0.006 } }, 1),
    refused: true,
  },
  "beverage-single-use-sleeve-over-lid": {
    create: () => AutoMovieArchetypeBeverageSingleUse.create({ location: { file: "src/executable/cases/beverageSingleUseCases.ts", line: 58, column: 19 }, kind: "takeawayCup", ...R.takeawayCup, sleeveHeight: 0.09 }, 1),
    refused: true,
  },
};
