/**
 * What the `coco-wholebody` pose pass did with one bound landmark in one
 * frame, in binding order.
 *
 * - `drawn`: its keypoint is in the frame: a face point the camera sees, or a
 *   toe keypoint whose two toe points are both in front of the camera.
 * - `hidden`: a face point placed in the frame that its own surface turned
 *   away, another drawn surface, or an unmeasurable surface hides.
 * - `unavailable`: no drawn figure owns its skin, its triangle is not drawn,
 *   it lies outside the view, or the other toe of its foot has no place.
 * - `undrawn`: a heel, which the pass binds but neither consumer draws.
 */
export interface IAutoMovieWholeBodyLandmarkState {
  /** COCO-WholeBody index of the landmark. */
  index: number;

  /** Inspection path of the skin its site lies on. */
  path: string;

  /** What the pass did with it. */
  state: "drawn" | "hidden" | "unavailable" | "undrawn";
}
