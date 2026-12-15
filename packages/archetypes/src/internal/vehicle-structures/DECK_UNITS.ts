import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeDeck } from "../../vehicles/water/AutoMovieArchetypeDeck";

/** Each dimension's unit, which its band shares. */
export const DECK_UNITS: Readonly<
  Record<AutoMovieArchetypeDeck.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  toprail: "m",
  wall: "m",
  rail: "m",
  lowest: "m",
  opening: "m",
  spacing: "m",
  breadth: "m",
  thickness: "m",
  mass: "kg",
};
