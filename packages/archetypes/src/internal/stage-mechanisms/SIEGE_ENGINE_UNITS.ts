import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";

/** Each dimension's unit. */
export const SIEGE_ENGINE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeSiegeEngine.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  armLength: "m",
  shortArm: "m",
  armMass: "kg",
  counterweight: "kg",
  projectile: "kg",
  axleHeight: "m",
  frameWidth: "m",
  cocked: "degrees",
  reach: "degrees",
  release: "degrees",
  winchRadius: "m",
  winchRatio: "",
  mass: "kg",
};
