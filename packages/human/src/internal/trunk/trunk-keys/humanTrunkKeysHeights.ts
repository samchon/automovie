import type { IAutoMovieHumanTrunkKeys } from "@automovie/interface";

import { HUMAN_TRUNK_LANDMARKS_FOLD_DROP } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_FOLD_DROP";

/**
 * The landmark heights, kept apart so the sections stay ordered: the waist
 * between the buttock and the axilla, the fold under the bust point by the
 * breast's lower pole, and the high hip midway.
 *
 * @param stations The measured landmark heights, mm.
 * @returns The waist, fold, bust and high hip heights, mm.
 */
export function humanTrunkKeysHeights(
  stations: IAutoMovieHumanTrunkKeys.IStations,
): IAutoMovieHumanTrunkKeys.Heights {
  const { buttock, axilla } = stations;
  const span: number = stations.cervicale - stations.crotch;
  const waist: number = Math.min(
    Math.max(stations.waist, buttock + 0.08 * span),
    axilla - 0.25 * span,
  );
  const top: number = Math.min(stations.bust, axilla - 0.04 * span);
  const fold: number = Math.max(
    waist + 0.05 * span,
    top - HUMAN_TRUNK_LANDMARKS_FOLD_DROP * span,
  );
  const bust: number = Math.max(fold + 0.02 * span, top);

  return { waist, fold, bust, highHip: (buttock + waist) / 2 };
}
