import { AutoMovieEnginePlanarRegion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMoviePlanarPoint, IAutoMovieVector3 } from "@automovie/interface";

import { measureHumanThreadOpening } from "../../authoring/internal/measureHumanThreadOpening";

const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;

/** Close a cuff-side entrance with triangles opposite its selected cloth. */
export function capGloveStallEntrance(seam: readonly number[], points: readonly IAutoMovieVector3[]): number[] {
  const { normal, centre } = measureHumanThreadOpening(points);
  const edge: IAutoMovieVector3 = vector.subtract(points[1]!, points[0]!);
  const x: IAutoMovieVector3 = vector.normalize(
    vector.addScaled(edge, normal, -vector.dot(edge, normal)),
  );
  const y: IAutoMovieVector3 = vector.cross(normal, x);
  const ring: IAutoMoviePlanarPoint[] = points.map(
    (point): IAutoMoviePlanarPoint => {
      const q: IAutoMovieVector3 = vector.subtract(point, centre);
      return { x: vector.dot(q, x), y: vector.dot(q, y) };
    },
  );
  const region = AutoMovieEnginePlanarRegion.triangulate(
    { outer: ring },
    "glove stall",
  );
  const cap: number[] = [];
  for (let at: number = 0; at < region.triangles.length; at += 3)
    for (const index of [at, at + 2, at + 1])
      cap.push(seam[region.sourceIndices[region.triangles[index]!]!]!);
  return cap;
}
