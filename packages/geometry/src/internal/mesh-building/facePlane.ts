import type { IAutoMovieVector3 } from "@automovie/interface";

import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";
import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import type { IFacePlane } from "./IFacePlane";

/**
 * Read the plane of a face from all of its corners.
 *
 * The cross products of a polygon's corners, taken from one of them, sum to
 * twice its area along its normal, so a straight corner adds nothing and no
 * corner is preferred. Moving every corner by the rounding of its coordinates
 * changes that sum by at most the rounding times the perimeter, twice for the
 * two edges at a corner and once more for the three axes. A face whose sum is
 * no larger encloses no area at any size, and the quotient of the two is the
 * angle its normal can turn.
 *
 * M. E. Newell's normal, in I. E. Sutherland, R. F. Sproull and R. A.
 * Schumacker, A Characterization of Ten Hidden-Surface Algorithms, 1974.
 *
 * @throws Error when the face encloses no area or its normal overflows.
 */
export function facePlane(
  corners: readonly IAutoMovieVector3[],
  face: number,
): IFacePlane {
  const origin: IAutoMovieVector3 = corners[0]!;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  let reach: number = 0;
  let perimeter: number = 0;
  corners.forEach((corner: IAutoMovieVector3, index: number): void => {
    const next: IAutoMovieVector3 = corners[(index + 1) % corners.length]!;
    const spans: IAutoMovieVector3 = cross(
      subtract(corner, origin),
      subtract(next, origin),
    );
    x += spans.x;
    y += spans.y;
    z += spans.z;
    reach = Math.max(
      reach, Math.abs(corner.x), Math.abs(corner.y), Math.abs(corner.z),
    );
    perimeter += length(subtract(next, corner));
  });
  const area: number = length({ x, y, z });
  // The area of a large face can overflow binary64.
  if (!(area < Infinity))
    throw new Error(`polyhedron face[${face}] needs a representable normal`);
  const rounding: number = nestedCoordinateRounding(reach);
  const tilt: number = (2 * Math.sqrt(3) * rounding * perimeter) / area;
  if (!(tilt < 1)) throw new Error(`polyhedron face[${face}] encloses no area`);
  return {
    normal: { x: x / area + 0, y: y / area + 0, z: z / area + 0 },
    rounding,
    tilt,
  };
}
