import type {
  IAutoMovieMeshTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";

export function pushFlatTriangle(
  target: IAutoMovieMeshTarget,
  corners: readonly [
    readonly [IAutoMovieVector3, number, number],
    readonly [IAutoMovieVector3, number, number],
    readonly [IAutoMovieVector3, number, number],
  ],
): void {
  const normal: IAutoMovieVector3 = normalize(
    cross(
      subtract(corners[1][0], corners[0][0]),
      subtract(corners[2][0], corners[0][0]),
    ),
  );
  const base: number = target.positions.length / 3;
  for (const [point, u, v] of corners) {
    target.positions.push(point.x, point.y, point.z);
    target.normals.push(normal.x, normal.y, normal.z);
    target.uvs.push(u, v);
  }
  target.indices.push(base, base + 1, base + 2);
}
