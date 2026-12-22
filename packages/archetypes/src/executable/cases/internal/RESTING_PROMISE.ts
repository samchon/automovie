import type { IArchetypePromise } from "../IArchetypePromise";

/** The model's lowest point is on the surface it is placed on. */
export const RESTING_PROMISE: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};
