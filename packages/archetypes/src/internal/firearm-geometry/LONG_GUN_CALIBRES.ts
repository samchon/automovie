import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";

/**
 * The bore's diameter of each breech-loading kind where its author gives none,
 * metres, between the lands of a rifled one: that of 223 Remington, of 12 gauge, of
 * 30-06 Springfield, which the M1903 fires, and of 30-30 Winchester.
 *
 * ESTIMATE: that these are the usual cartridges of their kinds.
 *
 * @reference [ANSI/SAAMI Z299.4-2025](https://saami.org/wp-content/uploads/2026/04/SAAMI-Z299.4-CFR-2025-Centerfire-Rifle-Approved-2-10-2025-2026-04-27.pdf):
 *   the bore diameters of the three rifle cartridges
 * @reference [ANSI/SAAMI Z299.2-2019](https://saami.org/wp-content/uploads/2025/09/ANSI-SAAMI-Z299.2-Shotshell-2019-Approved-2025-09-23.pdf):
 *   the least bore of 12 gauge
 */
export const LONG_GUN_CALIBRES: Readonly<
  Record<Exclude<AutoMovieArchetypeLongGun.Kind, "musket">, number>
> = {
  carbine: 0.219 * AutoMovieArchetypeUnits.INCH,
  shotgun: 0.725 * AutoMovieArchetypeUnits.INCH,
  rifle: 0.3 * AutoMovieArchetypeUnits.INCH,
  leverAction: 0.3 * AutoMovieArchetypeUnits.INCH,
};
