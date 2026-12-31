import type { IAutoMovieVector3, IAutoMovieWorldBounds } from "@automovie/interface";

import type { IPlaceRelation } from "./IPlaceRelation";
import { findPlacement } from "./findPlacement";
import { placePath } from "./placePath";
import { readRestExtent } from "./readRestExtent";
import { toLocalPoint } from "./toLocalPoint";
import { toWorldPoint } from "./toWorldPoint";

/**
 * How far one placed thing stands from another, between their boxes in the frame of the
 * other. It is 0 where they meet or overlap.
 */
export function relateDistance(
  path: readonly string[],
  from: readonly string[],
): IPlaceRelation {
  return {
    name: `distance of ${placePath(path)} from ${placePath(from)}`,
    read: (place) => {
      const [thing, other] = [findPlacement(place, path), findPlacement(place, from)];
      const own: IAutoMovieWorldBounds | null = thing ? readRestExtent(place, thing) : null;
      const met: IAutoMovieWorldBounds | null = other ? readRestExtent(place, other) : null;
      if (!thing || !other || !own || !met) return null;
      const corners: IAutoMovieVector3[] = [own.min.x, own.max.x].flatMap((x) =>
        [own.min.y, own.max.y].flatMap((y) =>
          [own.min.z, own.max.z].map((z) =>
            toLocalPoint(other.frame, toWorldPoint(thing.frame, { x, y, z })),
          ),
        ),
      );
      const gap = (axis: "x" | "y" | "z"): number => {
        const along: number[] = corners.map((corner) => corner[axis]);
        return Math.max(
          0,
          Math.min(...along) - met.max[axis],
          met.min[axis] - Math.max(...along),
        );
      };
      const [x, y, z] = [gap("x"), gap("y"), gap("z")];
      return [{ value: Math.sqrt(x * x + y * y + z * z), power: 1 }];
    },
  };
}
