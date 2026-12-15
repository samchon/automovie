import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { freezeXpbdInertiaMap } from "../../internal/xpbd-dynamics/freezeXpbdInertiaMap";
import { multiplyXpbdInertiaMatrix } from "../../internal/xpbd-dynamics/multiplyXpbdInertiaMatrix";
import { prepareXpbdInertiaApply } from "../../internal/xpbd-dynamics/prepareXpbdInertiaApply";

/**
 * A solver body's inertia maps.
 *
 * World vectors pass through the principal frame, and a substep freezes the
 * world inverse inertia as a row-major matrix.
 */
export namespace AutoMovieCoreXpbdInertia {
  /**
   * Prepare a world map through a body's principal inertia frame.
   *
   * It is `R D Rᵀ v`, `R` the body rotation times the inertia rotation and
   * `D` the diagonal map `principal`.
   *
   * @param orientation The body frame's world rotation.
   * @param inertiaRotation The principal frame's rotation in the body frame.
   * @param principal The diagonal map, on the vector in the principal frame.
   * @returns The world-frame map for this pose.
   */
  export function prepareApply(
    orientation: IAutoMovieQuaternion,
    inertiaRotation: IAutoMovieQuaternion,
    principal: (local: IAutoMovieVector3) => IAutoMovieVector3,
  ): (v: IAutoMovieVector3) => IAutoMovieVector3 {
    return prepareXpbdInertiaApply(orientation, inertiaRotation, principal);
  }

  /**
   * Freeze a linear map into its row-major matrix.
   *
   * Its columns are the map's images of the world axes.
   *
   * @param map The map.
   * @returns Its nine entries, row by row.
   */
  export function freeze(
    map: (v: IAutoMovieVector3) => IAutoMovieVector3,
  ): number[] {
    return freezeXpbdInertiaMap(map);
  }

  /**
   * Apply a row-major matrix to a world vector.
   *
   * @param m The matrix's nine entries, row by row.
   * @param v A world vector.
   * @returns The product.
   */
  export function multiply(
    m: readonly number[],
    v: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return multiplyXpbdInertiaMatrix(m, v);
  }
}
