import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { coordinateTolerance } from "./coordinateTolerance";

/** The joint range check caps angular overrun at one milliradian even on a coarser staging. */
const ANGLE: number = AutoMovieGeometryMath.degrees(0.001);

/**
 * Greatest way of a coordinate past the end of its range that counts as none, in its own unit.
 *
 * A curve between two solved poses never keeps a range to the last bit, so nobody asks for that.
 * What solves a movement and what judges it read the same number. A slide, a time and a channel
 * have the tolerance by which two of their values are one.
 */
export function coordinateAllowance(
  rig: IAutoMovieResolvedRig,
  number: number,
  tolerance: IAutoMovieTolerance,
): number {
  const { link, unit } = rig.coordinates[number]!;
  return link >= 0 && unit === "deg"
    ? Math.min(ANGLE, tolerance.angle)
    : coordinateTolerance(rig, number, tolerance);
}
