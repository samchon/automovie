import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mirrorPhysicalHullFaces } from "../convex-hull/physical-hull/mirrorPhysicalHullFaces";
import { mirrorPhysicalHullPoints } from "../convex-hull/physical-hull/mirrorPhysicalHullPoints";

/**
 * Reflect the points of a part's solid in the coordinate plane square to `across`, with
 * their hull where they have one.
 */
export function mirrorPartHull(
  points: readonly IAutoMovieVector3[],
  source: IAutoMoviePhysicalHullFaces.IHull | undefined,
  across: "x" | "y" | "z",
): {
  readonly points: IAutoMovieVector3[];
  readonly hull?: IAutoMoviePhysicalHullFaces.IHull;
} {
  const reflected: IAutoMovieVector3[] = mirrorPhysicalHullPoints(points, across);
  return source
    ? {
        points: reflected,
        hull: mirrorPhysicalHullFaces(reflected, source, across),
      }
    : { points: reflected };
}
