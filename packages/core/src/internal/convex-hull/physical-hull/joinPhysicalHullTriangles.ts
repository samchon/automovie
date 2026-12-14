import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";

/**
 * Make two triangles each other's neighbour across the given edges.
 *
 * @param a The first triangle.
 * @param edge The edge of `a`.
 * @param b The second triangle.
 * @param other The edge of `b`.
 */
export function joinPhysicalHullTriangles(
  a: IPhysicalHullTriangle,
  edge: number,
  b: IPhysicalHullTriangle,
  other: number,
): void {
  a.neighbours[edge] = b;
  a.sides[edge] = other;
  b.neighbours[other] = a;
  b.sides[other] = edge;
}
