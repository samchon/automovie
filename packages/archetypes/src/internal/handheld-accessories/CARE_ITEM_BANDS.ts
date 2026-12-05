import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeCareItem } from "../../props/AutoMovieArchetypeCareItem";
import { CARE_ITEM_BANDS_DATA_BRUSH } from "./CARE_ITEM_BANDS_DATA_BRUSH";
import { CARE_ITEM_BANDS_DATA_COMB } from "./CARE_ITEM_BANDS_DATA_COMB";
import { CARE_ITEM_BANDS_DATA_LIPSTICK } from "./CARE_ITEM_BANDS_DATA_LIPSTICK";
import { CARE_ITEM_BANDS_DATA_TISSUE } from "./CARE_ITEM_BANDS_DATA_TISSUE";
import { kgCareItemBandsData } from "./kgCareItemBandsData";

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
      CARE_ITEM_BANDS_DATA_TISSUE,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.203,
      0.213,
      CARE_ITEM_BANDS_DATA_TISSUE,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.0005,
      0.0005,
      "a soft two-ply sheet, not read at a source",
      true,
    ),
    mass: kgCareItemBandsData(0.001, 0.002),
  },
  comb: {
    length: AutoMovieArchetypeBand.metres(
      0.112,
      0.154,
      CARE_ITEM_BANDS_DATA_COMB,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.025,
      0.027,
      CARE_ITEM_BANDS_DATA_COMB,
      true,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.003,
      0.004,
      "comb spine thickness, not read at a source",
      true,
    ),
    mass: kgCareItemBandsData(0.01, 0.02),
  },
  toothbrush: {
    length: AutoMovieArchetypeBand.metres(
      0.18,
      0.197,
      CARE_ITEM_BANDS_DATA_BRUSH,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.011,
      0.011,
      CARE_ITEM_BANDS_DATA_BRUSH,
      true,
    ),
    mass: kgCareItemBandsData(0.015, 0.025),
  },
  tube: {
    mass: kgCareItemBandsData(0.02, 0.3),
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
      CARE_ITEM_BANDS_DATA_LIPSTICK,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.021,
      0.021,
      CARE_ITEM_BANDS_DATA_LIPSTICK,
    ),
    mass: kgCareItemBandsData(0.01, 0.03),
  },
};
