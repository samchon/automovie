import type {
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkKeys,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";

import { HUMAN_TRUNK_LANDMARKS_FOLD_DROP } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_FOLD_DROP";

/**
 * The landmark heights, kept apart so the sections stay ordered: the waist
 * between the buttock and the axilla, the fold under the bust point by the
 * breast's lower pole, and the high hip midway.
 *
 * @param ctx The context.
 * @param st The state.
 * @returns The waist, fold, bust and high hip heights, mm.
 */
export function humanTrunkKeysHeights(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): IAutoMovieHumanTrunkKeys.Heights {
  const w: number = Math.min(
    Math.max(st.waist, ctx.buttock + 0.08 * ctx.span),
    ctx.axilla - 0.25 * ctx.span,
  );
  const top: number = Math.min(st.bust, ctx.axilla - 0.04 * ctx.span);
  const f: number = Math.max(
    w + 0.05 * ctx.span,
    top - HUMAN_TRUNK_LANDMARKS_FOLD_DROP * ctx.span,
  );
  const b: number = Math.max(f + 0.02 * ctx.span, top);

  return { waist: w, fold: f, bust: b, highHip: (ctx.buttock + w) / 2 };
}
