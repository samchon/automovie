import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkInputs, IAutoMovieHumanTrunkKey, IAutoMovieHumanTrunkKeys, IAutoMovieHumanTrunkState } from "@automovie/interface";
import { AutoMovieHumanTrunkGuides } from "../../../generation/AutoMovieHumanTrunkGuides";
import { AutoMovieHumanTrunkShapes } from "../../../generation/AutoMovieHumanTrunkShapes";

import { heights } from "./heights";

export function sites(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
  col: IAutoMovieHumanTrunkColumn.IColumn,
): IAutoMovieHumanTrunkFeatures.ISites {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  const h: IAutoMovieHumanTrunkKeys.Heights = heights(ctx, st);
  const target: IAutoMovieHumanTrunkKey = AutoMovieHumanTrunkShapes.key(
    ctx.buttock,
    st.widths.buttock,
    AutoMovieHumanTrunkShapes.BUTTOCK,
    ctx.fixed.stature,
    AutoMovieHumanTrunkGuides.SHARE.anteriorAxillary,
  );

  return {
    crotch: ctx.fixed.crotch,
    buttock: ctx.buttock,
    iliocristale: ctx.iliocristale,
    omphalion: ctx.omphalion,
    waist: h.waist,
    fold: h.fold,
    bust: h.bust,
    axilla: ctx.axilla,
    furrowFrom: ctx.buttock + 0.05 * ctx.span,
    bustSpan: inputs.bustSpan,
    projection: st.projection,
    buttockProjection: col.at(ctx.buttock).back - target.back!,
    span: ctx.span,
    neck: ctx.seat.y,
  };
}
