/**
 * The continuity a join's blend keeps across both its rails: `G2`, the
 * position, the tangent plane and the normal curvature of each surface.
 *
 * The blend is the quintic Hermite in its cross parameter between the two
 * surfaces' 2-jets along their rails, so G2 holds exactly at the blend's
 * columns and to its interpolation between them.
 *
 * @todo Waits for the geometry package to blend a join at any stated order of
 *   continuity. Then the order that the caller states replaces this one word.
 */
export type AutoMovieConstructionContinuity = "G2";
