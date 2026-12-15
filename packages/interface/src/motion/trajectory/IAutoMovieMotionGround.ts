import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieWorldGroundSample } from "../../production/scene/IAutoMovieWorldGroundSample";

/**
 * A ground height field that entity-agnostic motion kernels read: the height of
 * the walking, driving or floating surface under a plan position.
 *
 * Heights are world metres along `+Y`, the canonical up, at world plan
 * coordinates `x` and `z`. A stride plants its feet on it and a ground fit
 * reads it under hooves, tyre patches or hull points. A kernel reads it only at
 * the plan positions it needs, so the field may be a closed form, a terrain
 * lookup or a sea surface sampled at one film second.
 */
export interface IAutoMovieMotionGround {
  /**
   * The ground's height under a world plan position, metres along `+Y`.
   *
   * @param x World `x`, metres.
   * @param z World `z`, metres.
   * @returns The surface height there.
   */
  height: (x: number, z: number) => number;

  /**
   * The surface normal under a world plan position, when the terrain has one. A
   * planted hoof can align its contact frame to this direction.
   *
   * @param x World `x`, metres.
   * @param z World `z`, metres.
   * @returns A finite world direction with positive `y`, or `null` where the
   *   surface has no known normal. Its length is immaterial.
   */
  normal?: (x: number, z: number) => IAutoMovieVector3 | null;

  /**
   * The ground's friction under a world plan position, dimensionless, not
   * negative; unknown when absent, so no foot slips.
   *
   * @param x World `x`, metres.
   * @param z World `z`, metres.
   * @returns The friction coefficient there.
   */
  friction?: (x: number, z: number) => number;

  /**
   * Optional paired plant lookup. A stride reads it once when placing each
   * plant and uses both answers, including a `null` normal. Include fallback
   * values for positions outside known terrain. Body fitting reads `height`.
   *
   * @param x World `x`, metres.
   * @param z World `z`, metres.
   * @returns World height and normal from the same support query.
   */
  sample?: (x: number, z: number) => IAutoMovieWorldGroundSample;
}
