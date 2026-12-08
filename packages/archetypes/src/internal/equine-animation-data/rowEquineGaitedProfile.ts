import type { IAutoMovieGaitTable } from "@automovie/interface";

import { GAITED_PROFILE_REDUCE } from "./GAITED_PROFILE_REDUCE";

/**
 * A row from a speed, a stride, the hind duty factor and the fore stance's
 * share of the hind's, reduced to the reference height.
 */
export function rowEquineGaitedProfile(
  speed: number,
  stride: number,
  hindDuty: number,
  foreShare: number,
): IAutoMovieGaitTable.IRow {
  return {
    speed: speed / GAITED_PROFILE_REDUCE,
    stride: stride / GAITED_PROFILE_REDUCE,
    deviation: 0,
    stance: (stride * hindDuty * foreShare) / GAITED_PROFILE_REDUCE,
    hindStance: (stride * hindDuty) / GAITED_PROFILE_REDUCE,
  };
}
