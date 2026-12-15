import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBag } from "../../props/container/AutoMovieArchetypeBag";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BAG_UNITS: Readonly<
  Record<AutoMovieArchetypeBag.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  handleDrop: "m",
  strapDrop: "m",
  pullHeight: "m",
  handleDiameter: "m",
  mass: "kg",
};
