import type { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";

/**
 * The kinds whose turning a thin shell states more nearly than a solid: an
 * inflated or a celluloid ball, and the hollow tennis and padel balls, whose
 * rubber and felt lie within a fifth of the radius.
 *
 * @todo A sphere cannot state how thick its wall is. A wall in metres, from which
 * the compiler takes the inertia, replaces this list; the squash ball, hollow
 * behind a quarter of its radius, lies between the two and stays solid till then.
 */
export const SPHERICAL_BALL_HOLLOW: readonly AutoMovieArchetypeSphericalBall.Kind[] = [
  "basketball", "football", "futsal", "handball", "padel", "tableTennis", "tennis", "volleyball",
];
