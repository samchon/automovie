import type {
  IAutoMovieModelSite,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import { length, subtract } from "../vectors/vector3";
import type { IModelPlacement } from "./IModelPlacement";
import { partSpan } from "./partSpan";
import type { placeModel } from "./placeModel";
import { siteThickness } from "./siteThickness";

/** A stated size as a number, for which a part gives its own along an axis of a frame. */
export function siteSize(
  layout: ReturnType<typeof placeModel>,
  value: IAutoMovieModelSite.Size,
  axis: "x" | "y" | "z",
  along: IAutoMovieTransform,
): number {
  if (typeof value === "number") return value;
  if ("between" in value) return length(subtract(layout.anchor(value.between[0]).translation,
    layout.anchor(value.between[1]).translation));
  if ("through" in value) {
    const piece = layout.placed.get(value.through);
    if (!piece || piece.element.drawn)
      throw new RangeError(`Unknown solid ${value.through}`);
    return siteThickness(along, piece);
  }
  const piece: IModelPlacement | undefined = layout.placed.get(value.part);
  if (!piece) throw new RangeError(`Unknown site support ${value.part}`);
  const direction: IAutoMovieVector3 = rotateVector(along.rotation, {
    x: Number(axis === "x"),
    y: Number(axis === "y"),
    z: Number(axis === "z"),
  });
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const form of piece.forms) {
    const [a, b] = partSpan(
      form.geometry,
      compose(piece.frame, form.frame),
      direction,
    );
    low = Math.min(low, a);
    high = Math.max(high, b);
  }
  return high - low;
}
