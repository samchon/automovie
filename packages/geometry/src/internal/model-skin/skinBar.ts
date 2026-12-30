import type { IAutoMovieVector3 } from "@automovie/interface";

import { resolvedEnd } from "../model-form/resolvedEnd";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { equals } from "../vectors/vector3";

/** Locate the two ends of the span that carries a skin, in model coordinates. */
export function skinBar(
  placement: IModelPlacement,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const { id, shape } = placement.element;
  if ((shape.type !== "strut" && shape.type !== "oval") ||
    shape.from.part !== null || shape.to.part !== null)
    throw new RangeError(`Skin bar ${id} needs resolved strut or oval endpoints`);
  // A changed span already has its own midpoint and final end levels.
  if (shape.type === "strut" && (shape.length || shape.rim || shape.wall?.overlap)) {
    const form = placement.forms[0];
    if (!form) throw new RangeError(`Skin bar ${id} needs a resolved height`);
    const { translation, rotation } = compose(placement.frame, form.frame);
    const point = preparePoint({ position: translation, rotation });
    if (form.strutWall) {
      const [from, to] = form.strutWall.stations;
      return [point({ x: 0, y: from!.y, z: 0 }), point({ x: 0, y: to!.y, z: 0 })];
    }
    if (form.geometry.type !== "primitive" || !("height" in form.geometry.shape))
      throw new RangeError(`Skin bar ${id} needs a resolved height`);
    const half: number = form.geometry.shape.height / 2;
    return [point({ x: 0, y: -half, z: 0 }), point({ x: 0, y: half, z: 0 })];
  }
  const { translation, rotation } = placement.frame;
  const place = preparePoint({ position: translation, rotation });
  const from: IAutoMovieVector3 = resolvedEnd(shape.from);
  const to: IAutoMovieVector3 = resolvedEnd(shape.to);
  if (equals(from, to)) throw new RangeError(`Skin bar ${id} has zero length`);
  return [place(from), place(to)];
}
