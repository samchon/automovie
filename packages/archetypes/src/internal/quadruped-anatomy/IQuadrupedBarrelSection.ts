/**
 * A quadruped's barrel, the trunk's and the hindquarters' solid. Its cross
 * section is an ellipse whose perimeter is the heart girth. The capsule runs
 * along the bar's axis and ends in half-ellipsoids, so it is the round capsule
 * of unit radius with its lateral axis scaled by the half-width and the other
 * two by the half-depth.
 *
 * In a part's own frame the axis is +Y, the lateral axis X and the dorsoventral
 * axis Z. These are the frame and centre that `AutoMovieArchetypeBuilder.rod`
 * gives a bar. The drawn and physical solid is the convex hull of rings sampled
 * on that surface. Each ring holds the exact lateral and dorsoventral extremes,
 * so the dorsal line, the belly and both flanks lie on the true oval.
 *
 * Package-private: workspace specs import it from its source path, and the
 * packed export map does not publish it.
 */
/** The barrel's elliptic cross section, metres. */
export interface IQuadrupedBarrelSection {
  /** The lateral semi-axis, from the median plane to either flank. */
  halfWidth: number;

  /** The dorsoventral semi-axis, from the axis to the back or the belly. */
  halfDepth: number;
}
