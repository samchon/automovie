import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceRelation } from "./IPlaceRelation";
import { findAnchorFrame } from "./findAnchorFrame";
import { placePath } from "./placePath";
import { toLocalPoint } from "./toLocalPoint";

/** Where one anchor lies in the frame of another, such as on which side of a doorway. */
export function relatePosition(
  path: readonly string[],
  from: readonly string[],
): IPlaceRelation {
  return {
    name: `position of ${placePath(path)} in ${placePath(from)}`,
    read: (place) => {
      const [own, other] = [findAnchorFrame(place, path), findAnchorFrame(place, from)];
      if (!own || !other) return null;
      const at: IAutoMovieVector3 = toLocalPoint(other, own.position);
      return [at.x, at.y, at.z].map((value) => ({ value, power: 1 }));
    },
  };
}
