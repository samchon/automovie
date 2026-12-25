import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";

/**
 * A grown rider's road bicycle, metres, degrees and kilograms, where its author
 * states none. Every figure is an estimate: no one maker's frame is read here.
 */
export const BICYCLE_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeBicycle.Dimension, number>>
> = {
  wheelDiameter: 0.687,
  headAngle: 72.5,
  forkOffset: 0.0475,
  bottomBracket: 0.275,
  crank: 0.1725,
  stance: 0.16,
  saddleHeight: 0.71,
  seatAngle: 73,
  saddleWidth: 0.145,
  saddleLength: 0.27,
  reach: 0.52,
  handlebarWidth: 0.42,
  gripDiameter: 0.023,
  chainstay: 0.42,
  pedalWidth: 0.09,
  pedalDepth: 0.08,
  lean: 35,
  mass: 11,
  frameTube: 0.032,
  frameWall: 0.0015,
  stayTube: 0.016,
  tyreWidth: 0.025,
  tyreDepth: 0.025,
  tyreGap: 0.01,
  wheelRim: 0.02,
  hubDiameter: 0.036,
  spokeDiameter: 0.002,
  frontHub: 0.1,
  rearHub: 0.13,
  chainLine: 0.0435,
  steeringLock: 70,
};
