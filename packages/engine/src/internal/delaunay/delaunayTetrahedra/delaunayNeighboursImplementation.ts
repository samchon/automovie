import type { IAutoMovieTetrahedralizedMesh } from "@automovie/interface";

/**
 * Each point's neighbours along the mesh's edges, ascending.
 * Parameter mesh: The mesh.
 * Parameter n: The number of points.
 * Returns: The neighbour lists by point.
 */
export function delaunayNeighboursImplementation(
  mesh: IAutoMovieTetrahedralizedMesh,
  n: number,
): number[][] {
  const neighbours: number[][] = Array.from(
    { length: n },
    (): number[] => [],
  );
  for (const t of mesh.tetrahedra)
    for (let a: number = 0; a < 4; a++)
      for (let b: number = 0; b < 4; b++)
        if (a !== b) neighbours[t[a]!]!.push(t[b]!);
  return neighbours.map((list: number[]): number[] =>
    list
      .sort((a: number, b: number): number => a - b)
      .filter(
        (point: number, index: number): boolean =>
          index === 0 || point !== list[index - 1],
      ),
  );
}
