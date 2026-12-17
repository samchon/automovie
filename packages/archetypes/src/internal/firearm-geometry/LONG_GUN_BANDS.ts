import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLongGun } from "../../weapons/AutoMovieArchetypeLongGun";
import { LONG_GUN_BEAD } from "./LONG_GUN_BEAD";
import { LONG_GUN_CARBINE_SOURCE } from "./LONG_GUN_CARBINE_SOURCE";
import { LONG_GUN_LEVER_SOURCE } from "./LONG_GUN_LEVER_SOURCE";
import { LONG_GUN_MODELS } from "./LONG_GUN_MODELS";
import { LONG_GUN_PULLS } from "./LONG_GUN_PULLS";
import { LONG_GUN_SHOTGUN_SOURCE } from "./LONG_GUN_SHOTGUN_SOURCE";
import { LONG_GUN_UNPUBLISHED_SOURCE } from "./LONG_GUN_UNPUBLISHED_SOURCE";

/**
 * The band of each free dimension of `createLongGun` a model leaves, by kind,
 * with the sources they are read at: kept apart from the producer, with its
 * models, so each file stays within its size.
 */
export const LONG_GUN_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLongGun.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeLongGun.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  carbine: {
    length: AutoMovieArchetypeBand.metres(
      30.5 * AutoMovieArchetypeUnits.INCH,
      30.5 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_CARBINE_SOURCE}: 30.5 in with the stock retracted, all three`,
    ),
    barrel: AutoMovieArchetypeBand.metres(
      14.5 * AutoMovieArchetypeUnits.INCH,
      14.5 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_CARBINE_SOURCE}: 14.5 in`,
    ),
    lengthOfPull: AutoMovieArchetypeBand.metres(
      10.75 * AutoMovieArchetypeUnits.INCH,
      0.29,
      `a collapsed adjustable stock's 10.75 in pull, seen only in retailer listings; ${LONG_GUN_UNPUBLISHED_SOURCE} for this carbine`,
      true,
    ),
    travel: AutoMovieArchetypeBand.metres(
      (33.75 - 30.5) * AutoMovieArchetypeUnits.INCH,
      (33.75 - 30.5) * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_CARBINE_SOURCE}: 33.75 in extended less 30.5 in retracted`,
    ),
    sightHeight: AutoMovieArchetypeBand.metres(
      2.6 * AutoMovieArchetypeUnits.INCH,
      2.6 * AutoMovieArchetypeUnits.INCH,
      "a 2.6 in sight plane above the bore, seen only in search results",
      true,
    ),
  },
  shotgun: {
    length: AutoMovieArchetypeBand.metres(
      39.5 * AutoMovieArchetypeUnits.INCH,
      39.5 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_SHOTGUN_SOURCE}: 39.5 in`,
    ),
    barrel: AutoMovieArchetypeBand.metres(
      18.5 * AutoMovieArchetypeUnits.INCH,
      18.5 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_SHOTGUN_SOURCE}: 18.5 in`,
    ),
    lengthOfPull: AutoMovieArchetypeBand.metres(
      13.87 * AutoMovieArchetypeUnits.INCH,
      13.87 * AutoMovieArchetypeUnits.INCH,
      `${LONG_GUN_SHOTGUN_SOURCE}: 13.87 in`,
    ),
    travel: AutoMovieArchetypeBand.metres(
      0.08,
      0.1,
      `pump stroke, ${LONG_GUN_UNPUBLISHED_SOURCE}`,
      true,
    ),
    sightHeight: LONG_GUN_BEAD,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3.18,
      3.18,
      `${LONG_GUN_SHOTGUN_SOURCE}: 7, the unit not stated on the page and taken as pounds`,
      true,
    ),
  },
  musket: {
    lengthOfPull: AutoMovieArchetypeBand.metres(
      LONG_GUN_PULLS.lever,
      LONG_GUN_PULLS.shotgun,
      "borrowed from the Marlin 336's and the Mossberg 590A1's read pulls because no record gives the Short Land's length of pull (searched: Museums Victoria, the London Museum, Colonial Williamsburg, Griffiths 1856; records-firearms-flintlock.md)",
      true,
    ),
    sightHeight: LONG_GUN_BEAD,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      10 * AutoMovieArchetypeUnits.POUND,
      10 * AutoMovieArchetypeUnits.POUND,
      "borrowed from Griffiths, The Artillerist's Manual (1856), p. 1, \"the flintlock musket\" of 10 lb, a US musket's (https://www.gutenberg.org/ebooks/73341.txt.utf-8), because no record gives a Short Land's weight (searched: Museums Victoria, the London Museum, the Royal Armouries, the National Army Museum; records-firearms-flintlock.md)",
      true,
    ),
    ball: AutoMovieArchetypeBand.metres(
      0.689 * AutoMovieArchetypeUnits.INCH,
      0.689 * AutoMovieArchetypeUnits.INCH,
      "borrowed from Griffiths, The Artillerist's Manual (1856), p. 1: the .753 in bore musket of 1842 fires a .689 in ball (https://www.gutenberg.org/ebooks/73341.txt.utf-8), because no record gives the Short Land's ball; the same bore as its nominal .75 (searched: Museums Victoria, the London Museum; records-firearms-flintlock.md)",
      true,
    ),
  },
  rifle: {
    barrel: AutoMovieArchetypeBand.metres(
      20 * AutoMovieArchetypeUnits.INCH,
      LONG_GUN_MODELS.rifle!.kar98k!.barrel!,
      "borrowed from Ruger's American Gen II 46902's 20 in barrel (https://ruger.com/products/americanRifleGenII/specSheets/46902.html) to the Kar 98k's, because neither M1903 manual gives its barrel's length (searched: TM 9-1270, FM 23-10; records-firearms-rifles.md)",
      true,
    ),
    lengthOfPull: AutoMovieArchetypeBand.metres(
      12 * AutoMovieArchetypeUnits.INCH,
      13.75 * AutoMovieArchetypeUnits.INCH,
      "borrowed from Ruger's American Gen II 46902's 12 to 13.75 in pull (https://ruger.com/products/americanRifleGenII/specSheets/46902.html), because neither service rifle's manual gives its pull (searched: TM 9-1270, FM 23-10, German Infantry Weapons 1943; records-firearms-rifles.md)",
      true,
    ),
    sightHeight: LONG_GUN_BEAD,
  },
  leverAction: {
    length: AutoMovieArchetypeBand.metres(
      38.625 * AutoMovieArchetypeUnits.INCH,
      38.625 * AutoMovieArchetypeUnits.INCH,
      LONG_GUN_LEVER_SOURCE,
    ),
    barrel: AutoMovieArchetypeBand.metres(
      20.25 * AutoMovieArchetypeUnits.INCH,
      20.25 * AutoMovieArchetypeUnits.INCH,
      LONG_GUN_LEVER_SOURCE,
    ),
    lengthOfPull: AutoMovieArchetypeBand.metres(
      LONG_GUN_PULLS.lever,
      LONG_GUN_PULLS.lever,
      LONG_GUN_LEVER_SOURCE,
    ),
    sightHeight: LONG_GUN_BEAD,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      7.5 * AutoMovieArchetypeUnits.POUND,
      7.5 * AutoMovieArchetypeUnits.POUND,
      LONG_GUN_LEVER_SOURCE,
    ),
  },
};
