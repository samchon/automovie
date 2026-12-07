import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";

/**
 * The flight data read, each with its source, metres and dimensionless
 * coefficients:
 *
 * - `sphere`: a sphere's drag coefficient, 0.47, "spheres exhibit a roughly
 *   constant drag with a CD value ~0.47" against the cross-sectional area (A.
 *   R. Collins, Cannonball Aerodynamic Drag,
 *   https://arc.id.au/CannonballDrag.html, on Miller and Bailey, J. Fluid
 *   Mech. 1979), inside NASA Glenn's ".07 to .5" on the projected frontal
 *   area
 *   (https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/shape-effects-on-drag/);
 *   provisional for a musket ball, whose supersonic flight Collins puts near
 *   1, for a grenade, whose fuze and lever are not counted, and for a stone,
 *   a rough spheroid rather than a smooth sphere.
 * - `arrow`: an arrow's drag coefficient, "about 1.5 for Re > 1.0 × 10^4" with
 *   a laminar boundary layer (Miyazaki et al., Aerodynamic properties of an
 *   archery arrow, Sports Engineering 16(1):43-54, 2013, abstract,
 *   https://www.bisp-surf.de/Record/PU201304002489); its reference area,
 *   which the abstract does not state, taken as the shaft's cross-section,
 *   provisional.
 * - `ballEmbed`: a musket ball's depth in wood, ".626-inch ball embedded ¾ inch
 *   in a dry loblolly pine post" (Scott et al., Colonial Era Firearm Bullet
 *   Performance, American Society of Arms Collectors, 2017, rev. 2024, p. 72,
 *   https://americansocietyofarmscollectors.org/wp-content/uploads/2024/07/I-Roundball-Shooting-Phase-1-Report-Revised-3-20-24.pdf).
 * - `arrowEmbed`: an arrow's depth in wood, a target arrow from a 65 lb bow at
 *   7 yards through an oak board 1 in thick, "a total depth of 2 inches"
 *   (Pope, A Study of Bows and Arrows, 1923, p. 357,
 *   https://digitalassets.lib.berkeley.edu/anthpubs/ucb/text/ucp013-011.pdf).
 * - `shotEmbed`: a round shot's least depth in earth, "a 6-pounder from 3½ feet
 *   to 4½ feet; ... 12-pounder from 8½ feet to 10 feet" in "common earth, dug
 *   up and well rammed" (Griffiths, The Artillerist's Manual, 1856, p. 199,
 *   https://www.gutenberg.org/ebooks/73341), the least of each range.
 * - `ground`: a restitution for a sphere striking soil, 0.30, the rockfall
 *   default for soil (Benoît et al., Evaluation of coefficients of
 *   restitution for rockfall modeling, 20th ICSMGE, 2022, p. 2381, Table 2,
 *   https://www.issmge.org/uploads/publications/1/120/ICSMGE_2022-408.pdf),
 *   measured on rock blocks, so read for a stone and provisional for iron
 *   shot and a grenade.
 *
 * Searched for #3482 without a figure, so left absent: a Mary Rose
 * arrowhead's size and mass, which would place an arrow's balance ahead of
 * its middle (Weapons of Warre's arrowhead chapter is not online; the
 * Fletchers' Company's Mary Rose page gives none, its heads having corroded
 * away); a crossbow bolt's drag (Mukaiyama et al. 2011's wind-tunnel study
 * was seen only in search results) and its depth in a target; a sphere's
 * rolling resistance on grass or ground; an iron, lead or grenade body's
 * restitution on ground measured as such; the M67 safety pin's pull and
 * travel (TM 43-0001-29 and FM 3-23.30 give the fuze's 4 to 5 s and the pin's
 * spread end, not its size; MIL-F-63446B's 1 to 8 lb is for the M230 and M231
 * practice fuzes).
 */
export const PROJECTILE_FLIGHT: Readonly<AutoMovieArchetypeProjectile.IFlight> = {
  sphere: 0.47,
  arrow: 1.5,
  ballEmbed: 0.75 * AutoMovieArchetypeUnits.INCH,
  arrowEmbed: 2 * AutoMovieArchetypeUnits.INCH,
  shotEmbed: {
    sixPounder: 3.5 * AutoMovieArchetypeUnits.FOOT,
    twelvePounder: 8.5 * AutoMovieArchetypeUnits.FOOT,
  },
  ground: 0.3,
};
