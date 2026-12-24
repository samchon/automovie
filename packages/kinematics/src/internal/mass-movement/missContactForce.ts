import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Measure how far the force of a contact is from what is stated and known of it at a second,
 * newtons.
 *
 * @param corners The force of each of its corners.
 * @param whole What all contacts give together, in axes whose y is upright.
 * @param stated Whether a stated share and a stated force count at that second.
 */
export function missContactForce(
  { normal, pull, share, force, slides, passes }: Omit<AutoMovieKinematicsMassSupport.IContact, "corners">,
  corners: readonly Vector[],
  whole: Vector,
  stated: boolean,
): number {
  const sum: Vector = corners.reduce((total, one) => V.add(total, one), NONE);
  const misses: number[] = [0];
  if (stated && share !== null) misses.push(Math.abs(sum.y - share * whole.y));
  if (!normal) return Math.max(...misses);
  const pressed: number = V.dot(sum, normal);
  if (stated && force !== null) misses.push(Math.abs(pressed - force));
  if (passes) {
    const along: number = V.dot(sum, passes.along);
    misses.push(passes.least - along, along - passes.most);
  }
  if (slides && pull !== Infinity) {
    const { against, friction } = slides;
    const along: number = V.dot(sum, against);
    misses.push(
      V.length(V.addScaled(V.addScaled(sum, normal, -pressed), against, -along)),
      friction * pressed - along,
      along - friction * (pressed + (pull ?? 0)),
    );
  }
  return Math.max(...misses);
}
