import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { centreQuadrupedLamenessArchetype } from "./centreQuadrupedLamenessArchetype";
import { rootQuadrupedLamenessArchetype } from "./rootQuadrupedLamenessArchetype";

/**
 * The nod angle, radians, that lifts the head's centre by a height, the
 * neck and head turning rigidly about the neck's root in the side view.
 * @param parts The neutral model's parts.
 * @param lift The head centre's rise, metres; negative lowers it.
 * @returns The nod angle, positive raising the head.
 */
export function raiseQuadrupedLamenessArchetype(
  parts: readonly IAutoMovieModelPart[],
  lift: number,
): number {
  const root: IAutoMovieVector3 = rootQuadrupedLamenessArchetype(parts, "neck");
  const head: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    centreQuadrupedLamenessArchetype(parts, "head"),
    root,
  );
  const reach: number = Math.hypot(head.y, head.z);
  return Math.asin((lift + head.y) / reach) - Math.atan2(head.y, head.z);
}
