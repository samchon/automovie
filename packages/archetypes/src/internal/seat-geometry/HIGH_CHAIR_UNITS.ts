import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeHighChair } from "../../furniture/AutoMovieArchetypeHighChair";

/** Uses metres for the chair and seat geometry and kilograms for body mass. */
export const HIGH_CHAIR_UNITS: Readonly<Record<AutoMovieArchetypeHighChair.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  width: "m",
  depth: "m",
  height: "m",
  seatHeight: "m",
  seatWidth: "m",
  seatDepth: "m",
  mass: "kg",
};
