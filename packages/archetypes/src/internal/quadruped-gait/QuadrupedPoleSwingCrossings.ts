import type { QuadrupedPoleSwingAim } from "./QuadrupedPoleSwingAim";

/*
 * A swing's lift over the authored poles its hoof crosses: the arc's apex that
 * keeps the terminal bar clear of each pole where the hoof's path passes over
 * it.
 *
 * The swing's lift is an arc, its apex times the swing's rise at each share
 * (`AutoMovieArchetypeQuadrupedMotion.prepareSwing`). The footing bounds the terminal
 * bar by the capsule of its radius about its axis (`QuadrupedObstacleShape`)
 * and a pole by its own capsule, so the two clear where every point of the
 * bar's axis lies at least the sum of both radii from the pole's axis. In the
 * pole's cross-section, a point at a horizontal distance short of that sum must
 * stand above the pole's axis by the circle's height there; the lift raises the
 * whole bar, so the apex a share asks is the largest such shortfall over the
 * rise there. The bar is read from the endpoint to the fetlock as the body
 * carries its rest attitude. A swing that crosses no pole needs none, and keeps
 * its gait's apex.
 */
/** Solve the extra clearance a particular swing needs above the poles. */
export type QuadrupedPoleSwingCrossings = (
  aim: QuadrupedPoleSwingAim,
  off: number,
  on: number,
) => () => number;
