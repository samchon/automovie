import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { addScaled, dot, length, subtract } from "../vectors/vector3";
import type { IModelPlacement } from "./IModelPlacement";
import { invertFrame } from "./invertFrame";

/**
 * The form of a bent part on which a point lies. An explicit one wins. Otherwise it is the
 * nearest along the course, and a boundary belongs to the later one.
 */
export function bendIndex(
  placed: IModelPlacement, reference: IAutoMovieModelAnchor["part"], point: IAutoMovieVector3,
): number {
  const bend = placed.bend!;
  const feature = reference && typeof reference === "object"
    ? reference.feature
    : undefined;
  if (feature !== undefined)
    return typeof feature === "number" ? feature : placed.element.features![feature]!;
  const { translation, rotation } = invertFrame(placed.frame);
  const own: IAutoMovieVector3 = preparePoint({ position: translation, rotation })(
    point,
  );
  let best: number = 0;
  let least: number = Infinity;
  for (const [i, { from, to }] of bend.spans.entries()) {
    const way: IAutoMovieVector3 = subtract(to, from);
    const whole: number = dot(way, way);
    const share: number = Math.max(
      0,
      Math.min(1, dot(subtract(own, from), way) / whole),
    );
    const off: IAutoMovieVector3 = subtract(own, addScaled(from, way, share));
    const gap: number = length(off);
    // Both sides of a boundary are equally near but for rounding.
    if (gap <= least + weldDistance(length(own) + length(from) + length(to))) {
      best = i;
      least = Math.min(least, gap);
    }
  }
  return best;
}
