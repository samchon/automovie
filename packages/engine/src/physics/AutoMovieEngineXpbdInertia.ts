import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { freezeXpbdInertiaMap } from "../internal/xpbd-dynamics/freezeXpbdInertiaMap";
import { multiplyXpbdInertiaMatrix } from "../internal/xpbd-dynamics/multiplyXpbdInertiaMatrix";
import { prepareXpbdInertiaApply } from "../internal/xpbd-dynamics/prepareXpbdInertiaApply";

/**
 * A solver body's inertia maps (`AutoMovieEngineXpbdBody`): a world vector taken
 * through its principal inertia frame, and the world inverse inertia frozen as
 * a row-major matrix for a substep.
 */
export namespace AutoMovieEngineXpbdInertia {
  /**
   * A world vector taken through a body's principal inertia frame: `R D R^T v`,
   * with `R` the body rotation times its inertia rotation and `D` the diagonal
   * map `principal` applies in that frame.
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
   * A linear map's row-major matrix, its columns the map's images of the world
   * axes.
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
   * A row-major matrix applied to a world vector.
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
