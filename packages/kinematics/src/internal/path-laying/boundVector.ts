import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { Bounds } from "../path-playing/Bounds";
import { boundPolynomial } from "./boundPolynomial";

/**
 * Greatest sizes of a vector with polynomial components and of its derivatives over the share of an
 * interval. Each is at most the length of the greatest sizes of the components.
 *
 * @param components Coefficients of each component from the lowest order up.
 */
export function boundVector(
  components: readonly (readonly number[])[],
  from: number,
  to: number,
): Bounds {
  const parts: readonly Bounds[] = components.map(
    (terms) => boundPolynomial(terms, from, to).sizes,
  );
  const size = (order: 0 | 1 | 2 | 3 | 4): number =>
    AutoMovieGeometryMath.norm(parts.map((part) => part[order]));
  return [size(0), size(1), size(2), size(3), size(4)];
}
