import type { IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkKeys, IAutoMovieHumanTrunkState } from "@automovie/interface";
import { AutoMovieHumanTrunkLandmarks } from "../../../generation/AutoMovieHumanTrunkLandmarks";

export function heights(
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
    top - AutoMovieHumanTrunkLandmarks.FOLD_DROP * ctx.span,
  );
  const b: number = Math.max(f + 0.02 * ctx.span, top);

  return { waist: w, fold: f, bust: b, highHip: (ctx.buttock + w) / 2 };
}
