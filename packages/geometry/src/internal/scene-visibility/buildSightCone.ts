import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareVertices } from "../convex-hull/planarHull/prepareVertices";
import type { ISightCone } from "./ISightCone";

/** Sine below which two rays are too close to state the plane through them. */
const PARALLEL: number = 1 / 1_048_576;

const ring = prepareVertices("x", "y");

/**
 * The narrowest convex cone around directions that all lean toward `axis`.
 *
 * @param directions Directions of any length with a positive part along the
 *   axis.
 * @param axis Unit direction.
 */
export function buildSightCone(
  directions: readonly IAutoMovieVector3[],
  axis: IAutoMovieVector3,
): ISightCone {
  // The world axis that leans least toward the cone's keeps the frame well
  // conditioned.
  const lean = [Math.abs(axis.x), Math.abs(axis.y), Math.abs(axis.z)];
  const least: number = lean.indexOf(Math.min(...lean));
  const right: IAutoMovieVector3 = V.normalize(
    V.cross(
      { x: least === 0 ? 1 : 0, y: least === 1 ? 1 : 0, z: least === 2 ? 1 : 0 },
      axis,
    ),
  );
  const up: IAutoMovieVector3 = V.cross(axis, right);
  const rays: IAutoMovieVector3[] = ring(
    directions.map((direction) => {
      const depth: number = V.dot(direction, axis);
      return {
        x: V.dot(direction, right) / depth,
        y: V.dot(direction, up) / depth,
        ray: V.normalize(direction),
      };
    }),
  ).map((corner) => corner.ray);
  const planes: IAutoMovieVector3[] = rays.flatMap((ray, index) => {
    const normal: IAutoMovieVector3 = V.cross(
      ray,
      rays[(index + 1) % rays.length]!,
    );
    const sine: number = V.length(normal);
    return sine > PARALLEL ? [V.scale(normal, 1 / sine)] : [];
  });
  return { rays, planes };
}
