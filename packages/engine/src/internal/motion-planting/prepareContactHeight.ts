import { IAutoMovieVector3 } from "@automovie/interface";

import type { ReadContactHeight } from "./ReadContactHeight";
import type { IContactPoint } from "./IContactPoint";

export function prepareContactHeight(
  index: number,
  groundAt: (x: number, z: number) => number,
  tolerance: number,
): ReadContactHeight {
  return (bones: readonly (IContactPoint | undefined)[]): number | null => {
    const point: IAutoMovieVector3 | undefined = bones[index]?.worldPosition;
    if (point === undefined) return null;
    const height: number = groundAt(point.x, point.z);
    return point.y <= height + tolerance ? height : null;
  };
}
