import type { AutoMovieArchetypeLadder } from "../../architecture/structure/AutoMovieArchetypeLadder";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * Metres for rung lengths, degrees for `pitch`, and kilograms per rung for
 * `mass`.
 */
export const LADDER_UNITS: Readonly<
  Record<AutoMovieArchetypeLadder.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  spacing: "m",
  width: "m",
  rungDiameter: "m",
  pitch: "degrees",
  mass: "kg",
};
