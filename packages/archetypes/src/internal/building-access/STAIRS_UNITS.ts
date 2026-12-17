import type { AutoMovieArchetypeStairs } from "../../architecture/building/AutoMovieArchetypeStairs";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * Metres for flight and rail lengths, a count for `steps`, kilograms per riser
 * for `mass`.
 */
export const STAIRS_UNITS: Readonly<
  Record<AutoMovieArchetypeStairs.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  steps: "",
  riser: "m",
  tread: "m",
  width: "m",
  railHeight: "m",
  railDiameter: "m",
  mass: "kg",
};
