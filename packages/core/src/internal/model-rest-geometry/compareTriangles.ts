import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITriangle } from "./ITriangle";

/* Order triangles by plane offset, then normal, then vertex coordinates. */
export function compareTriangles(a: ITriangle, b: ITriangle): number {
  const keys: number[] = [
    a.offset - b.offset,
    a.normal.x - b.normal.x,
    a.normal.z - b.normal.z,
    ...a.vertices.flatMap(
      (vertex: IAutoMovieVector3, index: number): number[] => [
        vertex.x - b.vertices[index]!.x,
        vertex.y - b.vertices[index]!.y,
        vertex.z - b.vertices[index]!.z,
      ],
    ),
  ];
  return keys.find((key: number): boolean => key !== 0) ?? 0;
}
