import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";

/**
 * The bore's diameter of each breech-loading kind where its author gives none,
 * metres. Authored near the usual cartridge of the kind; no source was read.
 */
export const LONG_GUN_CALIBRES: Readonly<
  Record<Exclude<AutoMovieArchetypeLongGun.Kind, "musket">, number>
> = {
  carbine: 0.0057,
  shotgun: 0.0185,
  rifle: 0.0079,
  leverAction: 0.0078,
};
