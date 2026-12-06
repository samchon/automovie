import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import {
  prepareSoftBodyClosedVolume,
} from "../soft-body-volume/prepareSoftBodyClosedVolume";

/**
 * Prepare the volume a closed sheet encloses, as a balloon's.
 *
 * Wrap the columns and close the ends using the pressure closure. Without
 * a pressure declaration, use tube caps. An inside-out surface reads negative.
 *
 * Follows JoltPhysics 7f019b7,
 * `Jolt/Physics/SoftBody/SoftBodyMotionProperties.cpp`, MIT.
 */
export function prepareSoftBodyVolume(
  domain: IAutoMovieSoftBodyDomain,
): (position: ArrayLike<number>) => number {
  return prepareSoftBodyClosedVolume(
    domain.lattice.columns,
    domain.lattice.rows,
    domain.pressure?.closure ?? "tube",
  );
}
