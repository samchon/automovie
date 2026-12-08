import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkColumn,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkPathsPoint } from "./humanTrunkPathsPoint";
import { humanTrunkPathsTaut } from "./humanTrunkPathsTaut";

/**
 * ISO 8559-1 5.4.10, side neck point to bust point: taut over the front of
 * the skin in the plane of the two points and the forward direction.
 */
export function humanTrunkPathsSideNeckToBust(
  column: IAutoMovieHumanTrunkColumn.IColumn,
  reliefs: readonly IAutoMovieLoftRelief[],
  neck: AutoMovieVector3Tuple,
  bust: AutoMovieVector3Tuple,
): number {
  const points: AutoMovieVector3Tuple[] = [];
  const count: number = 20;
  for (let i: number = 1; i < count; i++) {
    const f: number = i / count;
    const y: number = bust[1] + f * (neck[1] - bust[1]);
    const z: number = bust[2] + f * (neck[2] - bust[2]);
    points.push(humanTrunkPathsPoint(column.at(y), reliefs, z, "front"));
  }
  return humanTrunkPathsTaut(neck, bust, [1, 0, 0], points);
}
