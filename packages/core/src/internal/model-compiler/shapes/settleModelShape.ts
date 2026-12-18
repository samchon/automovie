import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLocalPoint } from "../../rigid-transforms/rigidTransform/prepareLocalPoint";
import { listModelShapeAnchors } from "./listModelShapeAnchors";
import { replaceModelShapeAnchors } from "./replaceModelShapeAnchors";

/**
 * A shape with every anchor among its points replaced by the anchor's origin in
 * the part's frame; the same object when it has none.
 *
 * Follows `Plane.to_local_coords` of build123d `fce780c8c0`
 * (`src/build123d/geometry.py`).
 *
 * @param frame The part's frame in the model.
 * @param place Reads an anchor's origin in the model.
 */
export function settleModelShape<Shape extends IAutoMovieModelShape>(
  shape: Shape,
  frame: IAutoMovieRigidTransform,
  place: (anchor: IAutoMovieModelAnchor) => IAutoMovieVector3,
): Shape {
  if (listModelShapeAnchors(shape).length === 0) return shape;
  const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareLocalPoint(frame);
  return replaceModelShapeAnchors(
    shape,
    (anchor: IAutoMovieModelAnchor): IAutoMovieVector3 => local(place(anchor)),
  ) as Shape;
}
