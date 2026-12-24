import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/** Rounding of the few products on both sides of the comparison. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Whether a contact can give a force of this direction, of any size, by pushing within its friction.
 *
 * One that slides gives only the direction of its friction in motion. An axle bounds a size, so with
 * one only a force without a part along its way counts.
 */
export function leansWithin(
  { normal, friction, slides, passes }: Pick<AutoMovieKinematicsMassSupport.IContact, "normal" | "friction" | "slides" | "passes">,
  force: Vector,
): boolean {
  const near: number = ROUNDING * V.length(force);
  if (
    passes &&
    (Math.abs(V.dot(force, passes.along)) > near ||
    passes.least > 0 ||
    passes.most < 0)
  )
    return false;
  if (!normal) return true;
  const along: number = V.dot(force, normal);
  const aside: Vector = V.addScaled(force, normal, -along);
  if (slides)
    return along > 0 &&
    V.length(V.addScaled(aside, slides.against, -slides.friction * along)) <= near;
  return along > 0 &&
    (friction === Infinity ||
    V.length(aside) <= (friction ??
    0) * along + near);
}
