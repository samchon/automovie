import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { ADA_RANGES } from "../building-access/ADA_RANGES";
import { STORAGE_ADM } from "./STORAGE_ADM";
import { STORAGE_BILLY } from "./STORAGE_BILLY";
import { STORAGE_HON } from "./STORAGE_HON";
import { STORAGE_LYON } from "./STORAGE_LYON";

/**
 * The band of each free dimension of createStorage, by kind, but those
 * its models fix.
 */
export const STORAGE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeStorage.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeStorage.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  wardrobe: {
    width: AutoMovieArchetypeBand.metres(
      1.2,
      1.2,
      `${STORAGE_ADM}: double wardrobe 600 x 1200 mm`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.6,
      0.6,
      `${STORAGE_ADM}: double wardrobe 600 x 1200 mm`,
    ),
    height: AutoMovieArchetypeBand.metres(
      1.8,
      2.1,
      "wardrobe height, not read at a source",
      true,
    ),
    pullHeight: AutoMovieArchetypeBand.metres(
      ADA_RANGES.hardware.low,
      ADA_RANGES.hardware.high,
      `${ADA_RANGES.hardware.source}; a cabinet's pulls share door hardware's range within ${ADA_RANGES.reach.source}`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      50,
      90,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  chest: {
    width: AutoMovieArchetypeBand.metres(
      0.75,
      0.75,
      `${STORAGE_ADM}: chest of drawers 450 x 750 mm`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.45,
      0.45,
      `${STORAGE_ADM}: chest of drawers 450 x 750 mm`,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.75,
      1.1,
      "chest of drawers height, not read at a source",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      25,
      50,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  filingCabinet: {
    width: AutoMovieArchetypeBand.metres(
      15 * AutoMovieArchetypeUnits.INCH,
      15 * AutoMovieArchetypeUnits.INCH,
      STORAGE_HON,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      25 * AutoMovieArchetypeUnits.INCH,
      25 * AutoMovieArchetypeUnits.INCH,
      STORAGE_HON,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      52 * AutoMovieArchetypeUnits.INCH,
      52 * AutoMovieArchetypeUnits.INCH,
      STORAGE_HON,
      true,
    ),
    travel: AutoMovieArchetypeBand.metres(
      (23 + 1 / 2) * AutoMovieArchetypeUnits.INCH,
      (23 + 1 / 2) * AutoMovieArchetypeUnits.INCH,
      `${STORAGE_HON}: a full-suspension drawer drawn its whole filing length`,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      40,
      60,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  locker: {
    height: AutoMovieArchetypeBand.metres(
      72 * AutoMovieArchetypeUnits.INCH,
      72 * AutoMovieArchetypeUnits.INCH,
      `${STORAGE_LYON}: the 72 in opening`,
    ),
    legs: AutoMovieArchetypeBand.metres(
      6 * AutoMovieArchetypeUnits.INCH,
      6 * AutoMovieArchetypeUnits.INCH,
      `${STORAGE_LYON}: 6 in legs`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      25,
      45,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  bookcase: {
    width: AutoMovieArchetypeBand.metres(0.8, 0.8, STORAGE_BILLY),
    depth: AutoMovieArchetypeBand.metres(0.28, 0.28, STORAGE_BILLY),
    height: AutoMovieArchetypeBand.metres(2.02, 2.02, STORAGE_BILLY),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      38,
      `${STORAGE_BILLY}: 36.85 kg packed, the assembled bookcase a little less`,
      true,
    ),
  },
};
