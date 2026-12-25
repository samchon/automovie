import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { equals } from "../vectors/vector3";

export function skinBar(
  placement: IModelPlacement,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const { id, shape } = placement.element;
  if ((shape.type !== "strut" && shape.type !== "oval") ||
    shape.from.part !== null || shape.to.part !== null)
    throw new RangeError(`Skin bar ${id} needs resolved strut or oval endpoints`);
  // Length and rim alter the actual span after the direction anchors
  // resolve. Read the finished bar rather than repeating that adjustment.
  if (shape.type === "strut" && (shape.length || shape.rim)) {
    const form = placement.forms[0]!;
    if (
      form.geometry.type !== "primitive" ||
      !("height" in
      form.geometry.shape)
    )
      throw new RangeError(`Skin bar ${id} needs a resolved height`);
    const { translation, rotation } = compose(placement.frame, form.frame);
    const point = preparePoint({ position: translation, rotation });
    const half: number = form.geometry.shape.height / 2;
    return [point({ x: 0, y: -half, z: 0 }), point({ x: 0, y: half, z: 0 })];
  }
  const { translation, rotation } = placement.frame;
  const place = preparePoint({ position: translation, rotation });
  const from: IAutoMovieVector3 = place({
    x: 0,
    y: 0,
    z: 0,
    ...shape.from.offset,
  });
  const to: IAutoMovieVector3 = place({ x: 0, y: 0, z: 0, ...shape.to.offset });
  if (equals(from, to)) throw new RangeError(`Skin bar ${id} has zero length`);
  return [from, to];
}
