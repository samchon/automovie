import type {
  IAutoMovieSurface,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as AutoMovieGeometrySurfaceGroundOperations from "../../operations/AutoMovieGeometrySurfaceGroundOperations";
import { UP } from "../vectors/vector3/UP";
import { vertexNormals } from "./vertexNormals";

const prepareSurfaceGround = AutoMovieGeometrySurfaceGroundOperations.prepareSurfaceGround;

/*
 * Fan each convex plan polygon, lifting every shared plan vertex once by the
 * surface's height rule.
 */
export function tessellatePolygons(
  surface: IAutoMovieSurface,
  polygons: IAutoMovieVector3[][],
): IAutoMovieTessellation {
  const positions: number[] = [];
  const indices: number[] = [];
  const ground: (x: number, z: number) => number = prepareSurfaceGround(
    surface,
  );
  const vertexByPlan: Map<string, number> = new Map();
  function vertexOf(point: IAutoMovieVector3): number {
    const key: string = `${point.x}/${point.z}`;
    const existing: number | undefined = vertexByPlan.get(key);
    if (existing !== undefined) return existing;
    const index: number = positions.length / 3;
    positions.push(point.x, ground(point.x, point.z), point.z);
    vertexByPlan.set(key, index);
    return index;
  }
  for (const polygon of polygons) {
    const vertices: number[] = polygon.map(vertexOf);
    for (let index: number = 1; index + 1 < vertices.length; ++index)
      indices.push(vertices[0]!, vertices[index + 1]!, vertices[index]!);
  }
  return { positions, normals: vertexNormals(positions, indices, UP), indices };
}
