import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";

/**
 * A long gun's drawn and read dimensions.
 */
export type LongGunLockDrawn = Readonly<
  Partial<Record<AutoMovieArchetypeLongGun.Dimension, number>>
>;
