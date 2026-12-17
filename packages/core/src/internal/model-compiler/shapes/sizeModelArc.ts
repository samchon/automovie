import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { ellipseSemiAxisRamanujan1 } from "../../ellipse-atlas/ellipseSemiAxisRamanujan1";

/**
 * Both semi-axes of an arc's ellipse, the one along Y from the perimeter where it
 * states that: {@link ellipseSemiAxisRamanujan1}.
 *
 * @throws {Error} If a semi-axis is not positive or no ellipse has the perimeter.
 */
export function sizeModelArc(
  radii: IAutoMovieModelEllipticArc["radii"],
): IAutoMovieProfilePoint {
  const { x } = radii;
  const y: number =
    "perimeter" in radii
      ? ellipseSemiAxisRamanujan1(radii.perimeter, x)
      : radii.y;
  for (const radius of [x, y])
    if (!(radius > 0 && radius < Infinity))
      throw new Error(`its arc's radius of ${radius} is no positive length`);
  return { x, y };
}
