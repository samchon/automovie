import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Dimension } from "./Dimension";

/**
 * Each dimension's unit, which its band and any model's figure for it share.
 */
export const UNITS: Readonly<
  Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  shaftDiameter: "m",
  edge: "m",
  headLength: "m",
  headMass: "kg",
  pouchLength: "m",
  pouchWidth: "m",
  width: "m",
  spurSetback: "m",
  gripSetback: "m",
  launchSpeed: "m/s",
  mass: "kg",
};
