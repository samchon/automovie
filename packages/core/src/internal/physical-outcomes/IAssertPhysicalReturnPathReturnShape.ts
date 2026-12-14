import type { preparePhysicalGeometryMinimumY } from "../physical-geometry/preparePhysicalGeometryMinimumY";
import type { preparePhysicalGeometryShape } from "../physical-geometry/preparePhysicalGeometryShape";

/**
 * A shape of a film's bodies and its fixed values.
 */
export interface IAssertPhysicalReturnPathReturnShape {
  /**
   * Its body's index in the film.
   */
  body: number;

  /**
   * Its segment's index in the body.
   */
  segment: number;

  /**
   * Its prepared geometry, without a pose.
   */
  geometry: ReturnType<typeof preparePhysicalGeometryShape>;

  minimumY: ReturnType<typeof preparePhysicalGeometryMinimumY>;

  /**
   * Its material's maximum compression, metres.
   */
  compression: number;
}
