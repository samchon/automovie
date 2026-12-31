import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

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
  force: IAutoMovieVector3,
): boolean {
  const near: number = ROUNDING * AutoMovieGeometryVector3.length(force);
  if (
    passes &&
    (Math.abs(AutoMovieGeometryVector3.dot(force, passes.along)) > near ||
    passes.least > 0 ||
    passes.most < 0)
  )
    return false;
  if (!normal) return true;
  const along: number = AutoMovieGeometryVector3.dot(force, normal);
  const aside: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(force, normal, -along);
  if (slides)
    return along > 0 &&
    AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(aside, slides.against, -slides.friction * along)) <= near;
  if (friction === Infinity) return along > 0;
  const rough: number = friction ?? 0;
  // Frictionless contacts have no friction cone to absorb a tiny tilt (e.g. e = 1e-7 or 2^-48),
  // so require exact zero transverse component when rough === 0.
  if (rough === 0)
    return along > 0 &&
    aside.x === 0 &&
    aside.y === 0 &&
    aside.z === 0;
  return along > 0 &&
    AutoMovieGeometryVector3.length(aside) <= rough * along + Math.min(near, rough * along);
}
