import { AutoMovieEnginePrimitiveSphereRings } from "../../geometry/AutoMovieEnginePrimitiveSphereRings";

/**
 * Cosine of half the tessellated sphere's latitude step, cos(π / (2 rings)):
 * how far inside the unit sphere each latitude-cell face plane can dip.
 */
export const SPHERE_RING_COSINE: number = Math.cos(
  Math.PI / (2 * AutoMovieEnginePrimitiveSphereRings),
);
