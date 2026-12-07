import type {
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkKeys,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_SHARE } from "../trunk-guides/HUMAN_TRUNK_GUIDES_SHARE";
import { HUMAN_TRUNK_SHAPES_AXILLA } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_AXILLA";
import { HUMAN_TRUNK_SHAPES_AXILLA_WIDTH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_AXILLA_WIDTH";
import { HUMAN_TRUNK_SHAPES_BUST } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_BUST";
import { HUMAN_TRUNK_SHAPES_BUTTOCK } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_BUTTOCK";
import { HUMAN_TRUNK_SHAPES_CROTCH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH";
import { HUMAN_TRUNK_SHAPES_FOLD } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_FOLD";
import { HUMAN_TRUNK_SHAPES_HIGH_HIP } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_HIGH_HIP";
import { HUMAN_TRUNK_SHAPES_SHOULDER } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_SHOULDER";
import { HUMAN_TRUNK_SHAPES_WAIST } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_WAIST";
import { humanTrunkShapesKey } from "../trunk-shapes/humanTrunkShapesKey";
import { humanTrunkKeysHeights } from "./humanTrunkKeysHeights";

/**
 * The column's keys at the landmark stations.
 *
 * @param ctx The context.
 * @param st The state.
 * @returns The keys by rising height, from the crotch to the neck's ring.
 */
export function humanTrunkKeys(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): IAutoMovieHumanTrunkKey[] {
  const h: IAutoMovieHumanTrunkKeys.Heights = humanTrunkKeysHeights(ctx, st);
  const S: number = ctx.fixed.stature;
  const share: number = HUMAN_TRUNK_GUIDES_SHARE.anteriorAxillary;

  return [
    humanTrunkShapesKey(
      ctx.fixed.crotch,
      st.groin,
      HUMAN_TRUNK_SHAPES_CROTCH,
      S,
      share,
    ),

    // The buttock point's back at the buttock's depth over the hip breadth
    // (ANSUR II): the base reaches the gluteal mass's measured depth, so the
    // gluteal relief only adds what the base still lacks there. Without
    // this place the base's back ran through the crotch and the high hip,
    // far inside, and the relief's peaked profile carried the whole depth
    // as a cone with a folded band under it.
    humanTrunkShapesKey(
      ctx.buttock,
      st.widths.buttock,
      HUMAN_TRUNK_SHAPES_BUTTOCK,
      S,
      share,
    ),

    // No front place at the high hip: its tape fixes the girth there, and the
    // abdominal wall's front runs from the buttock row to the waist.
    {
      ...humanTrunkShapesKey(
        h.highHip,
        st.widths.highHip,
        HUMAN_TRUNK_SHAPES_HIGH_HIP,
        S,
        share,
      ),
      front: null,
    },
    humanTrunkShapesKey(
      h.waist,
      st.widths.waist,
      HUMAN_TRUNK_SHAPES_WAIST,
      S,
      share,
    ),
    humanTrunkShapesKey(
      h.fold,
      st.widths.fold,
      HUMAN_TRUNK_SHAPES_FOLD,
      S,
      share,
    ),
    humanTrunkShapesKey(
      h.bust,
      st.widths.bust,
      HUMAN_TRUNK_SHAPES_BUST,
      S,
      share,
    ),
    humanTrunkShapesKey(
      ctx.axilla,
      HUMAN_TRUNK_SHAPES_AXILLA_WIDTH * st.widths.bust,
      HUMAN_TRUNK_SHAPES_AXILLA,
      S,
      st.anterior,
    ),
    {
      y: ctx.shoulderY,
      width: st.shoulderZ,
      middle: HUMAN_TRUNK_SHAPES_SHOULDER.middle * S,
      front: HUMAN_TRUNK_SHAPES_SHOULDER.front * S,
      back: HUMAN_TRUNK_SHAPES_SHOULDER.back * S,
      squareFront: HUMAN_TRUNK_SHAPES_SHOULDER.squareFront,
      squareBack: HUMAN_TRUNK_SHAPES_SHOULDER.squareBack,
      anterior: share,
    },
    {
      y: ctx.seat.y,
      width: ctx.seat.width,
      middle: ctx.seat.middle,
      front: ctx.seat.front[0],
      back: ctx.seat.back[0],
      squareFront: HUMAN_TRUNK_SHAPES_SHOULDER.squareFront,
      squareBack: HUMAN_TRUNK_SHAPES_SHOULDER.squareBack,
      anterior: share,
    },
  ];
}
