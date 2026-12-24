import type { IAutoMovieWeldMeshVertices } from "@automovie/interface";

import { meshWeldDistance } from "../meshWeldDistance";
import { weldPoints } from "../weldPoints";
import { pointLabel } from "./pointLabel";

/**
 * Number the distinct points of packed XYZ positions in first-occurrence
 * order. Points are one within `meshWeldDistance`, the rounding their size
 * brings. An incomplete tuple throws. A label is the exact position of the first
 * vertex at that point, and both signs of zero read `0`.
 *
 * @param positions Flat XYZ triples in metres.
 * @returns Owned identity labels and one identity index per source vertex.
 */
export function weldMeshVertices(
  positions: ArrayLike<number>,
  skipLabels: boolean = false,
): IAutoMovieWeldMeshVertices.IResult {
  if (positions.length % 3 !== 0)
    throw new Error("Mesh welding requires complete XYZ tuples.");
  const vertices: number[] = Array.from(
    weldPoints(positions, meshWeldDistance(positions)),
  );
  const labels: string[] = [];
  if (!skipLabels)
    for (let vertex: number = 0; vertex < vertices.length; ++vertex)
      if (vertices[vertex] === labels.length)
        labels.push(pointLabel(positions, vertex));
  return { labels, vertices };
}
