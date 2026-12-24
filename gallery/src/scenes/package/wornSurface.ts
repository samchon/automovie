import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/** The dimensions a fitted piece's model states of its wall, metres. */
interface IWall {
  /** Its plate. */
  thickness?: number;

  /** The radius of a dome's outside. */
  shellRadius?: number;

  /** The radius of the head that a dome was fitted to. */
  headRadius?: number;
}

/**
 * A body's measure at the outside of a piece worn on it, so the next piece over
 * it is built to that surface: their walls touch, half of both thicknesses apart
 * at their middles.
 *
 * Radii grow by the wall, breadths and depths by it on both sides. A dome's wall
 * holds its padding. The lengths and heights of the body stay.
 *
 * @param measure The measure the piece was built to.
 * @param wall The dimensions of the piece's model.
 * @returns The measure for the piece over it.
 */
export function wornSurface(measure: Readonly<IAutoMovieBodyMeasure>, wall: Readonly<IWall>): IAutoMovieBodyMeasure {
  const { thickness = 0, shellRadius, headRadius } = wall;
  const by: number = shellRadius === undefined || headRadius === undefined ? thickness : shellRadius - headRadius;
  return {
    ...measure,
    headRadius: measure.headRadius + by,
    upperArmRadius: measure.upperArmRadius + by,
    forearmRadius: measure.forearmRadius + by,
    thighRadius: measure.thighRadius + by,
    shankRadius: measure.shankRadius + by,
    chestBreadth: measure.chestBreadth + 2 * by,
    chestDepth: measure.chestDepth + 2 * by,
  };
}
