import type { IArchetypePromise } from "../IArchetypePromise";

/** A model weighs the mass its author declared. */
export const MASS_PROMISE: IArchetypePromise = {
  name: "the model weighs its mass",
  read: { type: "mass" },
  equals: { read: { type: "dimension", id: "mass" } },
};
