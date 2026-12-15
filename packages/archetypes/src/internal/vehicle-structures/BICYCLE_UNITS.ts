import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBicycle } from "../../vehicles/land/AutoMovieArchetypeBicycle";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BICYCLE_UNITS: Readonly<
  Record<AutoMovieArchetypeBicycle.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  wheelDiameter: "m",
  headAngle: "degrees",
  forkOffset: "m",
  bottomBracket: "m",
  crank: "m",
  stance: "m",
  saddleHeight: "m",
  seatAngle: "degrees",
  saddleWidth: "m",
  reach: "m",
  stem: "m",
  handlebarWidth: "m",
  gripDiameter: "m",
  mass: "kg",
};
