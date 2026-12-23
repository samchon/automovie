/**
 * The bell's drawn form, as shares of its mouth radius, and of its height where
 * the name says so. Authored: no bell was measured.
 */
export const BELL_PROFILE = {
  /** From the crossbeam down to the axle: the crown turns under the beam. */
  drop: 0.45,
  /** From the axle down to the bell's crown. */
  yoke: 0.2,
  /** Radius of the crown. */
  crown: 0.37,
  /** Radius where the shoulder meets the flare. */
  waist: 0.62,
  /** The flare's height, as a share of the bell's height. */
  flareHeight: 0.4,
  /** Radius of the thickened lip. */
  lip: 1.03,
  /** The lip's height, as a share of the bell's height. */
  lipHeight: 0.05,
  /** Radius of the clapper's ball. */
  ball: 0.12,
  /** Radius of the axle, its hangers and the yoke. */
  iron: 0.05,
} as const;
