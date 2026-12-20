import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";

/**
 * The cited flight data, each with its source and dimensionless coefficients:
 *
 * - `sphere`: a smooth cast-iron sphere's drag coefficient, 0.47, "spheres
 *   exhibit a roughly constant drag with a CD value ~0.47" against the
 *   cross-sectional area (A. R. Collins, Cannonball Aerodynamic Drag,
 *   https://arc.id.au/CannonballDrag.html, on Miller and Bailey, J. Fluid
 *   Mech. 1979), inside NASA Glenn's ".07 to .5" on the projected frontal area
 *   (https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/shape-effects-on-drag/).
 * - `ground`: a rock block's normal restitution striking soil, 0.30, the
 *   rockfall default for soil (Benoît et al., Evaluation of coefficients of
 *   restitution for rockfall modeling, 20th ICSMGE, 2022, p. 2381, Table 2,
 *   https://www.issmge.org/uploads/publications/1/120/ICSMGE_2022-408.pdf).
 */
export const PROJECTILE_FLIGHT: Readonly<AutoMovieArchetypeProjectile.IFlight> = {
  sphere: 0.47,
  ground: 0.3,
};
