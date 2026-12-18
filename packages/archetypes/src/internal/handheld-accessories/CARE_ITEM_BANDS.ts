import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import { CARE_ITEM_BRUSH_SOURCE } from "./CARE_ITEM_BRUSH_SOURCE";
import { CARE_ITEM_COMB_SOURCE } from "./CARE_ITEM_COMB_SOURCE";
import { CARE_ITEM_LIPSTICK_SOURCE } from "./CARE_ITEM_LIPSTICK_SOURCE";
import { CARE_ITEM_TISSUE_SOURCE } from "./CARE_ITEM_TISSUE_SOURCE";

/**
 * The band of each free dimension of `createCareItem`, by kind, with the
 * sources they are read at: kept apart from the producer so each file stays
 * within its size.
 */
export const CARE_ITEM_BANDS: typeof AutoMovieArchetypeCareItem.BANDS = {
  tissue: {
    length: AutoMovieArchetypeBand.metres(
      0.198,
      0.21,
      CARE_ITEM_TISSUE_SOURCE,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.203,
      0.213,
      CARE_ITEM_TISSUE_SOURCE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.0005,
      0.0005,
      "a soft two-ply sheet, not read at a source",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.001,
      0.002,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  comb: {
    length: AutoMovieArchetypeBand.metres(
      0.112,
      0.154,
      CARE_ITEM_COMB_SOURCE,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.025,
      0.027,
      CARE_ITEM_COMB_SOURCE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.003,
      0.004,
      "comb spine thickness, not read at a source",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.01,
      0.02,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  toothbrush: {
    length: AutoMovieArchetypeBand.metres(
      0.18,
      0.197,
      CARE_ITEM_BRUSH_SOURCE,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.011,
      0.011,
      CARE_ITEM_BRUSH_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.015,
      0.025,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  tube: {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.02,
      0.3,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  razor: {
    width: AutoMovieArchetypeBand.metres(
      0.012,
      0.016,
      "the handle's diameter; the razors' pages read do not give it",
      true,
    ),
  },
  lipstick: {
    length: AutoMovieArchetypeBand.metres(
      0.074,
      0.074,
      CARE_ITEM_LIPSTICK_SOURCE,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.021,
      0.021,
      CARE_ITEM_LIPSTICK_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.01,
      0.03,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
