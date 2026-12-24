import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { inverse, rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelPlacement } from "./IModelPlacement";

/** An explicit link wins. Otherwise a boundary belongs to the link toward the fixed end. */
export function bendIndex(
  placed: IModelPlacement, reference: IAutoMovieModelAnchor["part"], point: IAutoMovieVector3,
): number {
  const bend = placed.bend!;
  const feature = reference && typeof reference === "object"
    ? reference.feature
    : undefined;
  if (feature !== undefined)
    return typeof feature === "number" ? feature : placed.element.features![feature]!;
  const bar = compose(placed.frame, placed.forms[0]!.frame);
  const y: number = rotateVector(
    inverse(bar.rotation),
    subtract(point, bar.translation),
  ).y;
  return Math.min(
    bend.forms.length - 1,
    Math.max(0, Math.floor((y + bend.height / 2) / bend.step)),
  );
}
