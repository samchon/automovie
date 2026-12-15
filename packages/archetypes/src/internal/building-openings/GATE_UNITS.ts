import type { AutoMovieArchetypeGate } from "../../architecture/building/AutoMovieArchetypeGate";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Metres for physical gate dimensions and kilograms for mass. */
export const GATE_UNITS: Readonly<
  Record<AutoMovieArchetypeGate.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  passage: "m",
  width: "m",
  height: "m",
  length: "m",
  barrier: "m",
  reach: "m",
  arm: "m",
  mass: "kg",
};
