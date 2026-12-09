/**
 * Oblique head-underside station profile where the neck stretch ramp terminates
 * and the rigid head begins.
 *
 * Mathematical basis:
 * - Bilateral phase-symmetric function of `|theta| in [0, pi]`: transitions by
 *   C2 quintic smoothstep from `front` (menton, theta = 0) to `side` (sub-auricular,
 *   theta in `flat`), and from `side` to `back` (occiput, theta = pi).
 */
export interface IHumanTrunkLengthNeckTop {
  /** Anterior median neck-top station (menton), mm. */
  readonly front: number;
  /** Lateral flat-band neck-top station below the ear lobe, mm. */
  readonly side: number;
  /** Posterior median neck-top station (occiput / bitragion level), mm. */
  readonly back: number;
  /** Angular phase band `[fromRad, toRad]` in `(0, pi)` held flat at `side`. */
  readonly flat: readonly [number, number];
}
