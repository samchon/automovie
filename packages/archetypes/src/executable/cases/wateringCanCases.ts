import { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { refusalCases } from "./internal/refusalCases";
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
    refused: "A whole hand holds the rear handle's upright bar.",
  },
  "watering-can-spout-through-floor": {
    create: () => AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 30, column: 19 }, ...R, spoutRootHeight: 0.02 }, 1),
    refused: "The spout's inclined root lies above the floor.",
  },
  "watering-can-fill-wider-than-body": {
    create: () => AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 34, column: 19 }, ...R, fillDiameter: 0.2 }, 1),
    refused: "The fill opening lies inside the wall.",
  },
  ...refusalCases((change: Partial<typeof R>) =>
    AutoMovieArchetypeWateringCan.create({ location: { file: "src/executable/cases/wateringCanCases.ts", line: 38, column: 5 }, ...R, ...change }, 1), {
    "watering-can-spout-above-cover": [{ bodyHeight: 0.09 }, "The spout leaves the body below its cover."],
    "watering-can-spout-narrower-than-outlet": [{ spoutRootDiameter: 0.01 }, "The spout's root covers the outlet in the wall."],
    "watering-can-spout-as-wide-as-body": [{ spoutRootDiameter: 0.12 }, "The spout is narrow beside the round body."],
    "watering-can-solid-spout-tip": [{ spoutTipDiameter: 0.005 }, "The spout's tip is hollow."],
    "watering-can-spout-widens": [{ spoutTipDiameter: 0.05 }, "The spout narrows from the body."],
    "watering-can-rose-narrower-than-spout": [{ roseDiameter: 0.01 }, "The rose widens from the spout."],
    "watering-can-rear-handle-above-body": [{ rearHandleTop: 0.25 }, "The rear handle meets the body wall."],
    "watering-can-rear-handle-too-close": [{ rearHandleReach: 0.04 }, "The fingers pass behind the rear handle."],
    "watering-can-top-handle-too-low": [{ topHandleRise: 0.04 }, "The fingers pass under the top handle."],
    "watering-can-top-handle-too-short": [{ topHandleSpan: 0.1 }, "A whole hand holds the top handle's bar."],
    "watering-can-top-handle-in-fill-opening": [{ fillDiameter: 0.15 }, "The top handle stands on the cover beside the fill opening."],
    "watering-can-top-handle-past-body": [{ topHandleSpan: 0.19 }, "The top handle stays over the body."],
  }),
};
