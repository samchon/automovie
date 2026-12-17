import type { IAutoMovieRevolveProfile } from "../../geometry/sweep/IAutoMovieRevolveProfile";

/**
 * A drawn surface of a meridian turned about local Y. It has no mass and no
 * collider; declare a `tube` for a solid wall.
 */
export interface IAutoMovieModelShapeRevolution extends IAutoMovieRevolveProfile.IProps {
  /** Discriminator. */
  type: "revolution";
}
