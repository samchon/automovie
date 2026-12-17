import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const LONG_GUN_UNITS: Readonly<
  Record<
    AutoMovieArchetypeLongGun.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  barrel: "m",
  lengthOfPull: "m",
  travel: "m",
  sightHeight: "m",
  ball: "m",
  mass: "kg",
};
