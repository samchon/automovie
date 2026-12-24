import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";

/**
 * Dimensionless coefficients of a projectile's flight and landing.
 *
 * `sphere` is a round shot's drag coefficient over its cross-sectional area, and
 * `ground` the normal restitution of a stone that strikes soil.
 *
 * @reference Collins, Cannonball Aerodynamic Drag,
 *   https://arc.id.au/CannonballDrag.html: the roughly constant drag of a sphere
 *   below the speed of sound, about 0.47.
 * @reference Benoit et al. 2022, Evaluation of coefficients of restitution for
 *   rockfall modeling, 20th ICSMGE, p. 2381, Table 2,
 *   https://www.issmge.org/uploads/publications/1/120/ICSMGE_2022-408.pdf: the
 *   default normal restitution of soil, 0.30.
 */
export const PROJECTILE_FLIGHT: Readonly<AutoMovieArchetypeProjectile.IFlight> = {
  sphere: 0.47,
  ground: 0.3,
};
