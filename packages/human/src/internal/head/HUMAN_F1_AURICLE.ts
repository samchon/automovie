import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { HUMAN_F1_AURICLE_PARAMS } from "./HUMAN_F1_AURICLE_PARAMS";
import { buildHumanAuricleFamily } from "./auricle/buildHumanAuricleFamily";

/**
 * Realized conic-loft family for the f1 auricle (`+Z` side; mirrored in the
 * median plane for `-Z`), built from the pure specimen preset
 * {@link HUMAN_F1_AURICLE_PARAMS} through the general auricle builder
 * {@link buildHumanAuricleFamily}.
 */
export const HUMAN_F1_AURICLE: IAutoMovieHumanConicLoft.IFamily =
  buildHumanAuricleFamily(HUMAN_F1_AURICLE_PARAMS);
