/*
 * Primitive or declared convex-cell colliders in the model's space, using the
 * engine's contact-query vocabulary.
 *
 * A hand closes its fingers on these and a grasp reads a grip's width from
 * them, so each collider is the part's own solid, never a padded one: a box is
 * a box, a sphere a sphere, a capsule a capsule. A cylinder at least four radii
 * long becomes a capsule inside it, its round ends ending where the cylinder
 * ends, which keeps the width across it exact and costs the queries least; a
 * shorter cylinder and a cone become the convex hull of a ring of `SIDES`
 * points on each rim, exact along the part's own X and Z and inside the true
 * circle by less than 4 % of the radius between them. A plane has no solid and
 * gives none. A declared cell uses its exact local generating points under the
 * visible part's current rigid transform; separate wall cells preserve
 * cavities. An arbitrary mesh or atlas still has no inferred collider.
 */
/**
 * The contact material every archetype collider cites, which the consumer's
 * profile supplies.
 */
export const ARCHETYPE_SHAPES_MATERIAL: string = "archetype";
