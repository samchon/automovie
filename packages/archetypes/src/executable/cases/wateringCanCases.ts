import { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const R = AutoMovieArchetypeWateringCan.REFERENCE;

/** What a gardener needs of a watering can. */
export const wateringCanCases: Readonly<Record<string, IArchetypeCase>> = {
  "watering-can": {
    create: () => AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 13, column: 19 }, ...R }, 1),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      spanPromise("x", "bodyDiameter", ["floor", "wallLower", "wallUpper", "cover"]), spanPromise("y", "bodyHeight", ["floor", "wallLower", "wallUpper", "cover"]),
      facingPromise("rearHandle", "z", 180), facingPromise("topHandle", "y", 0), facingPromise("fillOpening", "y", 180),
      { name: "the fill opening is open", read: { type: "crossings", from: { site: "fillOpening", offset: { y: -0.01 } }, to: { site: "fillOpening", offset: { y: 0.1 } } }, equals: 0 },
      { name: "the water runs from the body through the spout", read: { type: "crossings", from: { site: "spout", offset: { y: -0.35 } }, to: { site: "spout", offset: { y: -0.001 } } }, equals: 0 },
      { name: "the water leaves through a hole of the rose", read: { type: "crossings", from: { site: "roseHead", offset: { x: 0.0059, y: -0.02, z: 0.0059 } }, to: { site: "roseHead", offset: { x: 0.0059, y: 0.01, z: 0.0059 } } }, equals: 0 },
      { name: "a full can does not run out of its spout", read: { type: "distance", from: { site: "fillOpening" }, to: { site: "spout" }, along: "y" }, least: 0 },
      { name: "the rose points along the spout", read: { type: "angle", from: { site: "roseHead", axis: "y" }, to: { site: "spout", axis: "y" } }, equals: 0, within: 1e-6 },
    ],
  },
  "watering-can-rear-handle-too-short": {
    create: () => AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 26, column: 19 }, ...R, rearHandleTop: 0.1 }, 1),
    refused: true,
  },
  "watering-can-spout-through-floor": {
    create: () => AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 30, column: 19 }, ...R, spoutRootHeight: 0.02 }, 1),
    refused: true,
  },
  "watering-can-fill-wider-than-body": {
    create: () => AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 34, column: 19 }, ...R, fillDiameter: 0.2 }, 1),
    refused: true,
  },
};
