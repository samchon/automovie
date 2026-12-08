import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadEarRidge,
  IAutoMovieHumanHeadEarRidgeAxis,
} from "@automovie/interface";

import { humanHeadEarRidgeAxisOf } from "../internal/head/head-ear-ridge-axis/humanHeadEarRidgeAxisOf";

/**
 * Original ridge coordinate sources and the frame that borrows a canonical
 * fork.
 *
 * @evidence contracts/common.md#principled-implementation Retains the original coordinate interpolation and projects the identical parent's fork frame along that original path.
 * @evidence contracts/common.md#clear-and-simple-design One regional axis owner serves ridge authoring and later whole-port readers.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Adds no resampled path, fitted frame or fabricated analytic transport jet.
 * @evidence contracts/common.md#meaningful-documentation Uses physical calibration-mm stations and preserves the borrowed frame and coordinate2 authority.
 * @evidence contracts/performance.md#efficient-algorithms Three linear coordinate admissions precede original-outline lookups and fixed frame work; an unbound path retains the engine minimal-axis owner's costs.
 * @evidence contracts/performance.md#reuse-equivalent-work The returned original coordinates supply both actual frames and later fork reading.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Only caller-owned coordinate preparations and the borrowed port survive with the returned axis; no global cache is retained.
 */
export namespace AutoMovieHumanHeadEarRidgeAxis {
  /**
   * Keep path points while a borrowed fork owns its entire initial plane.
   *
   * @evidence contracts/common.md#principled-implementation Original coordinate outlines share the parent's actual coordinate2 at the fork; its frame supplies the common normal before the branch turns toward its own remaining path points.
   * @evidence contracts/common.md#clear-and-simple-design One set of three source curves supplies positions, path tangents and subsequent port readers.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not refit a completed surface or fabricate analytic jets for numerical transported frames.
   * @evidence contracts/common.md#meaningful-documentation Fork coordinate2 uses the same physical-mm clock; normalized outline jets are converted once at authoring.
   * @evidence contracts/performance.md#efficient-algorithms Three linear coordinate admissions precede logarithmic bound-axis outline reads and fixed frame arithmetic. The unbound path additionally prepares the engine minimal axis and retains its own transport-query costs.
   * @evidence contracts/performance.md#reuse-equivalent-work The same admitted coordinates provide branch frames and all later port readings.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Only the returned axis and coordinate preparations retain the immutable parent port.
   */
  export function of(
    name: string,
    points: AutoMovieVector3Tuple[],
    stations: number[],
    normal: AutoMovieVector3Tuple,
    ports: IAutoMovieHumanHeadEarRidge.IPorts,
  ): IAutoMovieHumanHeadEarRidgeAxis.IOfResult {
    return humanHeadEarRidgeAxisOf(name, points, stations, normal, ports);
  }
}
