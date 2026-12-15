import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLight } from "../../props/household/AutoMovieArchetypeLight";

/** Common units for the saved practical-light measurement tables. */
export const LIGHT_UNITS: Readonly<
  Record<
    AutoMovieArchetypeLight.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  headDiameter: "m",
  height: "m",
  shade: "m",
  cord: "m",
  overall: "m",
  stem: "m",
  base: "m",
  bail: "m",
  mass: "kg",
};
