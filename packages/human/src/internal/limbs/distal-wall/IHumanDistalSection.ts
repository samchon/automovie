import type { IHumanDistalContour } from "./IHumanDistalContour";

/**
 * Calipers in the local transverse chart. The station is always in mm.
 * In-plane readings are in mm unless an instrument scale is declared on
 * the wall. Half divisions can occur at the centre of an odd reading.
 */
export interface IHumanDistalSection {
  /** Material station along the joint path, mm. */
  readonly stationMm: number;

  /**
   * Full span along u.
   *
   * @exclusiveMinimum 0
   */
  readonly depth: number;

  /**
   * Full span along v.
   *
   * @exclusiveMinimum 0
   */
  readonly breadth: number;

  /** Signed displacement of the caliper box centre from the joint path. */
  readonly centre?: readonly [number, number];

  /**
   * Full span along (u + v) / sqrt(2), if measured on an elliptical section.
   * With only two calipers the principal axes follow the chart.
   *
   * @exclusiveMinimum 0
   */
  readonly diagonal?: number;

  /** Non-elliptical contact and sag measurements in place of a diagonal. */
  readonly contour?: IHumanDistalContour;
}
