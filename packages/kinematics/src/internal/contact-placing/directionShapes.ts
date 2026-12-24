import type { IAutoMovieStagingAddress } from "@automovie/interface";

import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { IStatedDirection } from "./IStatedDirection";

/**
 * The lines by which a relation limits one level direction itself.
 *
 * @param along Unit direction in the plane of the ground in which its value grows.
 */
export function directionShapes(
  { least, most }: IStatedDirection,
  along: IPlanePoint,
  statement: IAutoMovieStagingAddress,
): readonly IPlaceShape[] {
  const edge = (sign: 1 | -1, size: number): IPlaceShape => ({
    type: "edge",
    x: sign * along.x,
    z: sign * along.z,
    size: sign * size,
    by: { type: "statement", statement },
  });
  return [
    ...(least === null ? [] : [edge(-1, least)]),
    ...(most === null ? [] : [edge(1, most)]),
  ];
}
