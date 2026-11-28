import {
  IAutoMovieDrawingFrame,
  type IAutoMovieDrawingTriangle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineDrawingEpsilon } from "../AutoMovieEngineDrawingEpsilon";
import { drawingPlaneDistance } from "./drawingPlaneDistance";

/*
 * Keep only the part of a triangle soup beyond the cut plane, the side a cut
 * leaves standing.
 *
 * Each triangle is clipped against the plane, with corners within
 * AutoMovieEngineDrawingEpsilon of it kept, and the surviving convex polygon
 * is re-fanned into triangles that keep the source winding. New edges lying in
 * the plane are exactly what the cut linework draws, and the drafter drops
 * their silhouette so no segment is drafted twice.
 * Parameter frame: Page basis whose origin and normal define the cut plane.
 * Parameter triangles: World triangles of one drawable.
 * Returns: The kept triangles, in input order, in world metres.
 */
export function clipDrawingTriangles(
  frame: IAutoMovieDrawingFrame,
  triangles: readonly IAutoMovieDrawingTriangle[],
): IAutoMovieDrawingTriangle[] {
  const kept: IAutoMovieDrawingTriangle[] = [];
  for (const triangle of triangles) {
    const corners: IAutoMovieVector3[] = [triangle.a, triangle.b, triangle.c];
    const distances: number[] = corners.map(
      (corner: IAutoMovieVector3): number =>
        drawingPlaneDistance(frame, corner),
    );
    const polygon: IAutoMovieVector3[] = [];
    for (let index: number = 0; index < 3; ++index) {
      const next: number = (index + 1) % 3;
      const da: number = distances[index]!;
      const db: number = distances[next]!;
      if (da <= AutoMovieEngineDrawingEpsilon) polygon.push(corners[index]!);
      if (da * db < 0)
        polygon.push(
          AutoMovieEngineVector3.lerp(
            corners[index]!,
            corners[next]!,
            da / (da - db),
          ),
        );
    }
    for (let index: number = 1; index + 1 < polygon.length; ++index)
      kept.push({
        a: polygon[0]!,
        b: polygon[index]!,
        c: polygon[index + 1]!,
      });
  }
  return kept;
}
