import type { IAutoMovieResolvedBone } from "../../pose/IAutoMovieResolvedBone";
import type { IAutoMovieSweep } from "./IAutoMovieSweep";
import type { IAutoMovieSweepBinding } from "./IAutoMovieSweepBinding";

/**
 * Authored sweep and resolved pose inputs for bone-driven regeneration.
 */
export namespace IAutoMoviePoseSweep {
  /**
   * Rest sweep, authored bone binding and two resolved poses for rebuilding a
   * sweep in model space.
   *
   * Departure direction and any end tangents turn with the corresponding
   * endpoint bones. Pose compilation computes the rotated station planes, then
   * interpolates their turns relative to the posed spine.
   */
  export interface IProps {
    /**
     * Rest sweep in the resolved bones' model metre frame. The output can share
     * unchanged section, guide and feature records.
     */
    sweep: IAutoMovieSweep;

    /**
     * The joints that carry the controls of the spine and turn the stations.
     */
    binding: IAutoMovieSweepBinding;

    /**
     * Borrowed resolved rest transforms, identified by their bone IDs and
     * expressed in model coordinates.
     */
    rest: readonly IAutoMovieResolvedBone[];

    /**
     * Borrowed resolved current transforms in the same coordinate frame. Every
     * referenced identity must resolve in both poses.
     */
    posed: readonly IAutoMovieResolvedBone[];

    /**
     * Largest share of the authored rest volume by which the posed one may differ
     * from it. One scale factor of the stations of several joints is then settled to it.
     * Omission leaves the volume free. Where no scale reaches that volume, the
     * nearest is kept and the miss is told.
     *
     * @exclusiveMinimum 0
     */
    volumeDeviation?: number;
  }
}
