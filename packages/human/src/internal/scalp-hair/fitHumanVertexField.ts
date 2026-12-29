import { fitHumanVertexFields } from "./fitHumanVertexFields";

/**
 * Fit one value per vertex to a field over a surface, so that the field drawn
 * between the vertices comes closest to the true one.
 *
 * A value read at the vertex alone aliases: a feature smaller than the triangles
 * around the vertex spreads over all of them or is missed.
 *
 * Triangles that see nothing of the field, and the vertices they hold alone,
 * stay at zero and out of the system.
 *
 * @reference Kavan, Bargteil and Sloan 2011, Least Squares Vertex Baking,
 *   Computer Graphics Forum 30(4), sections 3.1 to 3.3: the system of equation
 *   9 with the edge-based term of equation 13 at the 0.1 of its measured scenes,
 *   and its clamping to the range of the field. The samples stand evenly over
 *   each triangle instead of at random. The system is solved by conjugate
 *   gradients instead of a direct factorization.
 *
 * @param positions Vertices, three numbers each, metres.
 * @param indices Corners of the triangles, one number to every place.
 * @param spacing Greatest distance between two samples of a triangle, metres.
 * @param field Reads the field, from zero to one, at barycentric weights of a triangle.
 * @returns Values from zero to the field's greatest and the residual if unresolved.
 */
export function fitHumanVertexField(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  spacing: number,
  field: (triangle: number, a: number, b: number, c: number) => number,
): ReturnType<typeof fitHumanVertexFields>[number] {
  return fitHumanVertexFields(
    positions,
    indices,
    spacing,
    1,
    (
      triangle: number,
      a: number,
      b: number,
      c: number,
      _active: readonly boolean[],
      out: Float64Array,
    ): void => {
      out[0] = field(triangle, a, b, c);
    },
  )[0]!;
}
