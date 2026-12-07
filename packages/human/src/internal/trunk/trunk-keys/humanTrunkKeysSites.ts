import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkInputs,
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkKeys,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_SHARE } from "../trunk-guides/HUMAN_TRUNK_GUIDES_SHARE";
import { HUMAN_TRUNK_SHAPES_BUTTOCK } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_BUTTOCK";
import { humanTrunkShapesKey } from "../trunk-shapes/humanTrunkShapesKey";
import { humanTrunkKeysHeights } from "./humanTrunkKeysHeights";

/**
 * What the features stand on, for a state and its column.
 *
 * @param ctx The context.
 * @param st The state.
 * @param col The column.
 * @returns The landmark heights and the tapes that size the features.
 */
export function humanTrunkKeysSites(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
  col: IAutoMovieHumanTrunkColumn.IColumn,
): IAutoMovieHumanTrunkFeatures.ISites {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  const h: IAutoMovieHumanTrunkKeys.Heights = humanTrunkKeysHeights(ctx, st);
  const target: IAutoMovieHumanTrunkKey = humanTrunkShapesKey(
    ctx.buttock,
    st.widths.buttock,
    HUMAN_TRUNK_SHAPES_BUTTOCK,
    ctx.fixed.stature,
    HUMAN_TRUNK_GUIDES_SHARE.anteriorAxillary,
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
