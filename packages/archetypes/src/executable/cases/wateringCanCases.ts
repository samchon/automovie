import { AutoMovieArchetypeWateringCan } from "../../templates/props/AutoMovieArchetypeWateringCan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";
import { faultyCases } from "./internal/faultyCases";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";
const R = AutoMovieArchetypeWateringCan.REFERENCE;

/** The same can without the sizes of a hand. */
const { gripLength: _length, gripClearance: _clearance, ...CAN } = R;

/** The spout's root meets the wall and no part of it stands inside the can. */
const SEATED: IArchetypePromise = {
  name: "the spout's root lies on the wall",
  read: { type: "gap", from: ["spout"], to: ["wallLower"] },
  equals: 0,
  within: 1e-6,
};

/** What a gardener needs of a watering can. */
export const wateringCanCases: Readonly<Record<string, IArchetypeCase>> = {
  "watering-can": {
    create: () => asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...R }), { seed: 1 }),
    promises: [
      RESTING_PROMISE, MASS_PROMISE,
      spanPromise("x", "bodyDiameter", ["floor", "wallLower", "wallUpper", "cover"]), spanPromise("y", "bodyHeight", ["floor", "wallLower", "wallUpper", "cover"]),
      facingPromise("rearGrip", "z", 180), facingPromise("topGrip", "y", 0), facingPromise("fillMouth", "y", 180),
      { name: "the fill opening is open", read: { type: "crossings", from: { site: "fillMouth", offset: { y: -0.01 } }, to: { site: "fillMouth", offset: { y: 0.1 } } }, equals: 0 },
      { name: "the water runs from the body through the spout", read: { type: "crossings", from: { site: "mouth", offset: { y: -0.35 } }, to: { site: "mouth", offset: { y: -0.001 } } }, equals: 0 },
      { name: "the water leaves through a hole of the rose", read: { type: "crossings", from: { site: "roseHead", offset: { x: 0.0059, y: -0.02, z: 0.0059 } }, to: { site: "roseHead", offset: { x: 0.0059, y: 0.01, z: 0.0059 } } }, equals: 0 },
      { name: "a full can does not run out of its spout", read: { type: "distance", from: { site: "fillMouth" }, to: { site: "mouth" }, along: "y" }, least: 0 },
      { name: "the rose points along the spout", read: { type: "angle", from: { site: "roseHead", axis: "y" }, to: { site: "mouth", axis: "y" } }, equals: 0, within: 1e-6 },
      { name: "the spout ends its rise above its root", read: { type: "distance", from: { at: { y: R.spoutRootHeight } }, to: { site: "mouth" }, along: "y" }, equals: { read: { type: "dimension", id: "spoutRise" } } },
      { name: "the spout ends its reach out of the body", read: { type: "distance", from: { at: { z: R.bodyDiameter / 2 } }, to: { site: "mouth" }, along: "z" }, equals: { read: { type: "dimension", id: "spoutReach" } } },
      SEATED,
    ],
  },
  "watering-can-wide-level-spout": {
    create: () => asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...R, spoutRootDiameter: 0.1, spoutRootHeight: 0.11, spoutRise: 0.15, spoutReach: 0.3 }), { seed: 1 }),
    promises: [SEATED],
  },
  "watering-can-spout-widens": {
    create: () => asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...R, spoutTipDiameter: 0.05 }), { seed: 1 }),
    promises: [SEATED],
  },
  "watering-can-rose-narrower-than-spout": {
    create: () => asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...R, roseDiameter: 0.016 }), { seed: 1 }),
    promises: [SEATED],
  },
  // Without a hand's sizes, a low handle is judged by its own bends alone.
  "watering-can-for-a-finger-with-one-hole": {
    create: () => asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...CAN, rearHandleTop: 0.1, build: { rows: 1, hole: 0.3 } }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      SEATED,
      { name: "the water leaves through the middle of the rose", read: { type: "crossings", from: { site: "roseHead", offset: { y: -0.02 } }, to: { site: "roseHead", offset: { y: 0.01 } } }, equals: 0 },
    ],
  },
  "watering-can-rear-handle-too-short": {
    create: () => asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...R, rearHandleTop: 0.1 }), { seed: 1 }),
    faults: "A whole hand holds the rear handle's upright bar.",
  },
  "watering-can-spout-through-floor": {
    create: () => asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...R, spoutRootHeight: 0.02 }), { seed: 1 }),
    faults: "The spout's root lies above the floor.",
  },
  "watering-can-fill-wider-than-body": {
    create: () => asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...R, fillDiameter: 0.2 }), { seed: 1 }),
    faults: "The fill opening lies inside the wall.",
  },
  ...faultyCases((change: Partial<typeof R>) =>
    asPartCase("case", AutoMovieArchetypeWateringCan.part({ ...R, ...change }), { seed: 1 }), {
    "watering-can-spout-above-cover": [{ spoutRootHeight: 0.2 }, "The spout leaves the body below its cover."],
    "watering-can-spout-ending-low": [{ spoutRise: 0.1 }, "The spout ends above the cover, so a full can does not run out."],
    "watering-can-spout-of-thick-wall": [{ wallThickness: 0.007 }, "The spout's wall is thin beside its root."],
    "watering-can-spout-narrower-than-outlet": [{ spoutRootDiameter: 0.01 }, "The spout's root covers the outlet in the wall."],
    "watering-can-solid-spout-tip": [{ spoutTipDiameter: 0.005 }, "The spout's tip is hollow."],
    "watering-can-rear-handle-above-body": [{ rearHandleTop: 0.25 }, "The rear handle meets the body wall."],
    "watering-can-rear-handle-too-close": [{ rearHandleReach: 0.04 }, "The fingers pass behind the rear handle."],
    "watering-can-top-handle-too-low": [{ topHandleRise: 0.04 }, "The fingers pass under the top handle."],
    "watering-can-top-handle-too-short": [{ topHandleSpan: 0.1 }, "A whole hand holds the top handle's bar."],
    "watering-can-top-handle-in-fill-opening": [{ fillDiameter: 0.15 }, "The top handle stands on the cover beside the fill opening."],
    "watering-can-rose-in-top-handle": [{ spoutReach: 0.03, roseDiameter: 0.16 }, " into topGrip "],
    "watering-can-top-handle-past-body": [{ topHandleSpan: 0.19 }, "The top handle stays over the body."],
  }),
};
