import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeCareItem } from "../../models/props/equipment/AutoMovieArchetypeCareItem";
import { CARE_ITEM_LIPSTICK_SOURCE } from "./CARE_ITEM_LIPSTICK_SOURCE";

/**
 * The band of each free dimension of `createCareItem`, by kind, with the
 * sources they are read at: kept apart from the producer so each file stays
 * within its size.
 */
export const CARE_ITEM_BANDS: typeof AutoMovieArchetypeCareItem.BANDS = {
  tissue: {},
  comb: {},
  toothbrush: {},
  tube: {},
  razor: {},
  lipstick: {
    caseLength: AutoMovieArchetypeBand.metres(
      0.074,
      0.074,
      CARE_ITEM_LIPSTICK_SOURCE,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.021,
      0.021,
      CARE_ITEM_LIPSTICK_SOURCE,
    ),
  },
};
