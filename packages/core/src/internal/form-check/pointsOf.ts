import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

/*
 * Every vertex of a mesh as a point, the mutants' input.
 */
export function pointsOf(mesh: IAutoMovieMesh): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (let at: number = 0; at < mesh.positions.length; at += 3)
    points.push({
      x: mesh.positions[at]!,
      y: mesh.positions[at + 1]!,
      z: mesh.positions[at + 2]!,
    });
  return points;
}
