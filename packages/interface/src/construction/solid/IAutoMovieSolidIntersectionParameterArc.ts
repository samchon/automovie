/** The `kind: "arc"` variant of `Parameter`. */
export interface IAutoMovieSolidIntersectionParameterArc {
  /**
   * Requested arclength over the whole loop times a turn, for a long thin
   * part lying along its host (a lid, a lip, a helix rim, a groove), whose
   * half planes about one centre cross its curve twice. The loop is walked
   * first by pseudo-arclength continuation (each step on the plane square to
   * the curve's tangent at the predicted point). The accepted walk is sampled
   * at uniform accumulated chord distances, and the current parameter uses
   * its foot on the periodic cubic B-spline guide: `(P - Q(t)) . Q'(t) = 0`.
   * The resulting parameter approximates the intersection's exact arclength.
   */
  kind: "arc";

  /** Whether the part's rail leans along its station lines. */
  lean?: boolean;
}
