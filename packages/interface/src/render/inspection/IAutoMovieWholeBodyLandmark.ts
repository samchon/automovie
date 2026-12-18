import type { IAutoMovieDrawnSurfacePoint } from "./IAutoMovieDrawnSurfacePoint";

/**
 * One COCO-WholeBody keypoint bound to a material point of a drawn figure's
 * skin, which the `coco-wholebody` pose pass places from the posed surface.
 *
 * `index` follows the COCO-WholeBody order (Jin et al., ECCV 2020, as
 * mmpose's `coco_wholebody.py` names it): 17 left big toe, 18 left small toe,
 * 19 left heel, 20 to 22 the right foot likewise, and 23 to 90 the 68 face
 * points in the iBUG 300-W markup. The jaw contour, 23 to 39, moves along the
 * visible silhouette as the head turns, so it is not one surface point and
 * cannot be bound here. A binding holds each index at most once per drawn
 * object, and only for the topology its sites name.
 */
export interface IAutoMovieWholeBodyLandmark {
  /**
   * COCO-WholeBody index: 17 to 22 for the feet, 40 to 90 for the inner face.
   *
   * @minimum 17
   * @maximum 90
   * @multipleOf 1
   */
  index: number;

  /** The skin point the keypoint is drawn at. */
  site: IAutoMovieDrawnSurfacePoint;
}
