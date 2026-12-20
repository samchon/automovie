import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { equals } from "../vectors/vector3";

export function skinBar(placement: IModelPlacement): [IAutoMovieVector3, IAutoMovieVector3] {
  const { id, shape } = placement.element;
  if ((shape.type !== "strut" && shape.type !== "oval") ||
    shape.from.part !== null || shape.to.part !== null)
    throw new RangeError(`Skin bar ${id} needs resolved strut or oval endpoints`);
  const { translation, rotation } = placement.frame;
  const place = preparePoint({ position: translation, rotation });
  const from: IAutoMovieVector3 = place({ x: 0, y: 0, z: 0, ...shape.from.offset });
  const to: IAutoMovieVector3 = place({ x: 0, y: 0, z: 0, ...shape.to.offset });
  if (equals(from, to)) throw new RangeError(`Skin bar ${id} has zero length`);
  return [from, to];
}
