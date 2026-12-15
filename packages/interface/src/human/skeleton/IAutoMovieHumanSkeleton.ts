import type { IAutoMovieHumanBindBone } from "./IAutoMovieHumanBindBone";
import type { IAutoMovieHumanBodyCalibration } from "../anthropometry/IAutoMovieHumanBodyCalibration";
import type { IAutoMovieHumanBonePlacement } from "./IAutoMovieHumanBonePlacement";
import type { IAutoMovieHumanFootSurface } from "../lofting/IAutoMovieHumanFootSurface";
import type { IAutoMovieHumanNeckSurface } from "../lofting/IAutoMovieHumanNeckSurface";
import type { IAutoMovieHumanPoseClamp } from "../rig/IAutoMovieHumanPoseClamp";

/**
 * Registered-body bind/posed skeleton snapshots, clinical clamps and reusable
 * projection evaluators.
 *
 * The interface package owns these declarations; AutoMovieHumanSkeleton in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanSkeleton {
  /** Stickman skeleton at its bind and under the requested pose. */
  export interface IOutput {
    /** Bones at the bind, the achieved posture, in metres, parent before child. */
    bones: IAutoMovieHumanBindBone[];

    /**
     * Registered-body placement of every bone under `params.pose`, in the order
     * of `bones`; no scene transform is applied.
     */
    posed: IAutoMovieHumanBonePlacement[];

    /**
     * The chest wall's compression under the pose, metres along the chest's
     * inward normal (`IAutoMoviePose.compression`), which a drawing shows as
     * the chest's deformation; none when absent.
     */
    compression?: number;

    /** Pose fields whose requested value lay outside the range and was clamped. */
    clamped: IAutoMovieHumanPoseClamp[];

    /**
     * Owned exterior neck snapshot at rest when requested, metres; independent
     * of rig radii and pivots.
     */
    readonly neckSurface?: Readonly<IAutoMovieHumanNeckSurface.IOutput>;

    /**
     * Deeply frozen canonical foot paths shared by this fixed body's
     * evaluations.
     */
    readonly footSurface?: Readonly<IAutoMovieHumanFootSurface.IOutput>;
  }

  /**
   * The options argument of AutoMovieHumanSkeleton.prepare. Prepare one fixed
   * body's joints, clinical axes and mm-to-metre scales once. The returned
   * evaluator reuses the existing channel/clamp/FK code and owns joint
   * arrays/maps, compiled canonical readers and one private local/world
   * placement cache, optional exterior neck data and scales. Its optional
   * project capability compiles requested bones and their ancestors for
   * numerical trials, retaining all channel clamps while omitting rest/exterior
   * snapshot copies. Each evaluation reads all current scalar values; identical
   * applied local controls and parent placement reuse exact branch arithmetic.
   * Public tuples/arrays are copied, so caller mutation and later evaluations
   * cannot change earlier snapshots. The calibration and input are not
   * retained. Recreate when the body changes. Exterior admission runs only when
   * requested; ordinary skeleton generation does not depend on it. Foot paths
   * are deeply frozen once and shared, rather than copied during every
   * numerical FK evaluation.
   *
   * @param params Fixed body input; each evaluation supplies its own public
   *   pose.
   * @param options Explicit exterior-display admission; omitted by one-shot
   *   generation.
   * @returns Reusable clinical evaluator with independent output arrays and
   *   optional neck snapshots.
   */
  export interface IPrepareOptions {
    /**
     * Include the independent exterior-display descriptor; omitted or false
     * skips its admission and materialization.
     */
    neckSurface?: boolean;
    /**
     * Include frozen canonical foot paths and actual source landmark
     * addresses; omitted or false skips their materialization.
     */
    footSurface?: boolean;
    /**
     * The body already calibrated from these same `params`; omission
     * recalibrates, while a supplied value must describe the same body.
     */
    calibration?: IAutoMovieHumanBodyCalibration;
  }
}
