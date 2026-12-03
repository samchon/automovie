/**
 * A support surface assigned to a logical space, accepted by an `on-support`
 * relation.
 *
 * Bearing is judged by the finite probes described by
 * `IAutoMoviePropRelation`, not an exhaustive surface intersection. Its
 * anchor is a point inside the widest convex piece at the surface height
 * there, with identity rotation/unit scale, or `null` for a surface with no
 * area; it does not align its rotation to the support slope.
 */
export interface IAutoMoviePropRelationTargetSurface {
  /** Selects a support-surface target. */
  kind: "surface";

  /** Id of exactly one built environment staged with the shot. */
  environment: string;

  /** The `surface.id` of an entry in that environment's `surfaces` list. */
  surface: string;
}
