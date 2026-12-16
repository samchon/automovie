import type { AutoMovieSoftTetherDistance } from "./AutoMovieSoftTetherDistance";

/**
 * Long-range tethers that keep every free particle within a bounded distance of
 * its nearest held anchor, so cloth near an anchor cannot stretch however few
 * sweeps a step runs.
 *
 * The Long Range Attachments of Kim, Chentanez and Müller-Fischer 2012 ("Long
 * range attachments: a method to simulate inextensible clothing in computer
 * games", SCA 2012), as Jolt Physics (MIT) builds and projects them. Each free
 * particle is tethered to the held anchor nearest along the structural and
 * shear rest edges. The tether's length is `stretch` times the chosen rest
 * distance to that anchor. After every sweep, a particle beyond its tether is
 * moved onto it, toward the anchor; the anchor does not move. A moving anchor a
 * boundary sample releases is no tether root at that step, and its particles
 * are tethered to the nearest anchor still held. A particle no held anchor
 * reaches has no tether.
 */
export interface IAutoMovieSoftTethers {
  /** Which rest distance sets each tether's length. */
  distance: AutoMovieSoftTetherDistance;

  /**
   * The tether's length as a multiple of its rest distance, dimensionless; at
   * least 1. `1.01` lets the cloth stretch 1 % past rest before the tether
   * holds it.
   *
   * @minimum 1
   */
  stretch: number;
}
