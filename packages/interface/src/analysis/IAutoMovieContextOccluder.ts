import type { IAutoMovieHalfSpacePlane } from "../architecture/IAutoMovieHalfSpacePlane";

/**
 * One neighbouring mass, as the intersection of its half-spaces.
 *
 * It is a blocker only, with no material, interior or ownership. Each plane
 * keeps the points where `dot(normal, point) <= offset`, so normals point out
 * of the mass. Validation checks the plane count and non-zero normals, not that
 * the intersection is non-empty or bounded.
 */
export interface IAutoMovieContextOccluder {
  /**
   * Stable occluder identity, unique within the context and never equal to a
   * building-owned id.
   */
  id: string;

  /** Non-blank open semantic label such as `neighbour-tower` or `boundary-wall`. */
  kind: string;

  /**
   * Half-spaces whose intersection is the mass; at least four, since fewer
   * cannot bound a solid in three dimensions.
   *
   * @minItems 4
   */
  planes: IAutoMovieHalfSpacePlane[];
}
