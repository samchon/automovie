import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ceilLog2Binary64 } from "../../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { weldDistance } from "../../mesh-topology/weldDistance";
import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";
import { buildPhysicalHullMesh } from "./buildPhysicalHullMesh";

/**
 * Outward supporting planes of the convex hull, one per boundary triangle.
 * Coplanar triangles may repeat a plane. This avoids building polygon loops
 * and measuring interior depths when only the half-spaces are needed.
 *
 * @param points All points in one coordinate frame.
 * @returns Unit normals and offsets in the input length unit, or no planes
 *   when the points span no volume at the hull's weld distance.
 */
export function buildPhysicalHullPlanes(
  points: readonly IAutoMovieVector3[],
): readonly Plane[] {
  if (points.length < 4) return [];
  let reach: number = 0;
  for (const { x, y, z } of points)
    reach = Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
  if (reach === 0) return [];

  // Squared cross products have fourth degree. Leave room for differences
  // as small as the weld distance before squaring, even on a narrow face.
  const unit: number = reach < powerOfTwo(-200) || reach > powerOfTwo(200)
    ? powerOfTwo(Math.max(-1022, Math.min(1023, ceilLog2Binary64(reach))))
    : 1;
  const local: readonly IAutoMovieVector3[] = unit === 1
    ? points
    : points.map(
        ({ x, y, z }): IAutoMovieVector3 => ({
          x: x / unit,
          y: y / unit,
          z: z / unit,
        }),
      );
  const { faces } = buildPhysicalHullMesh(local, weldDistance(reach / unit));
  return faces.map(
    ({ normal: [x, y, z], offset }: IPhysicalHullTriangle): Plane => ({
      normal: { x, y, z },
      offset: offset * unit,
    }),
  );
}

type Plane = Pick<IAutoMoviePhysicalHullFaces.IFace, "normal" | "offset">;
