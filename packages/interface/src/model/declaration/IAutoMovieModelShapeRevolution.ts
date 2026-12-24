import type { IAutoMovieRevolveProfile } from "../../geometry/sweep/IAutoMovieRevolveProfile";

/**
 * A drawn surface of a meridian turned about local Y. It has no collider, and no mass
 * unless its part is `hollow`; declare a `tube` for a solid wall.
 */
export interface IAutoMovieModelShapeRevolution extends IAutoMovieRevolveProfile.IProps {
  /** Discriminator. */
  type: "revolution";
}
