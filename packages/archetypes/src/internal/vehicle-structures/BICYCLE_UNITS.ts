import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BICYCLE_UNITS: Readonly<
  Record<AutoMovieArchetypeBicycle.Dimension, AutoMovieModelUnit>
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
  chainstay: "m",
  saddleLength: "m",
  pedalWidth: "m",
  pedalDepth: "m",
  lean: "degrees",
  mass: "kg",
  seatTube: "m",
  frameTube: "m",
  frameWall: "m",
  stayTube: "m",
  tyreWidth: "m",
  tyreDepth: "m",
  tyreGap: "m",
  wheelRim: "m",
  hubDiameter: "m",
  spokeDiameter: "m",
  frontHub: "m",
  rearHub: "m",
  chainLine: "m",
  chainStep: "m",
  chainRun: "m",
  chainLean: "degrees",
  steeringLock: "degrees",
};
