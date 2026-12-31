import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceRelation } from "./IPlaceRelation";
import { findAnchorFrame } from "./findAnchorFrame";
import { placePath } from "./placePath";
import { rotatePoint } from "./rotatePoint";

/** Which way the `+Z` of one anchor points in the frame of another. */
export function relateFacing(
  path: readonly string[],
  from: readonly string[],
): IPlaceRelation {
  return {
    name: `facing of ${placePath(path)} from ${placePath(from)}`,
    read: (place) => {
      const [own, other] = [findAnchorFrame(place, path), findAnchorFrame(place, from)];
      if (!own || !other) return null;
      const { x, y, z, w } = other.rotation;
      const way: IAutoMovieVector3 = rotatePoint(
        { x: -x, y: -y, z: -z, w },
        rotatePoint(own.rotation, { x: 0, y: 0, z: 1 }),
      );
      return [way.x, way.y, way.z].map((value) => ({ value, power: 0 }));
    },
  };
}
