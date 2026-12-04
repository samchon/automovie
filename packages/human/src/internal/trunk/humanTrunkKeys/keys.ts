import type { IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkKey, IAutoMovieHumanTrunkKeys, IAutoMovieHumanTrunkState } from "@automovie/interface";
import { AutoMovieHumanTrunkGuides } from "../../../generation/AutoMovieHumanTrunkGuides";
import { AutoMovieHumanTrunkShapes } from "../../../generation/AutoMovieHumanTrunkShapes";

import { heights } from "./heights";

export function keys(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): IAutoMovieHumanTrunkKey[] {
  const h: IAutoMovieHumanTrunkKeys.Heights = heights(ctx, st);
  const S: number = ctx.fixed.stature;
  const share: number = AutoMovieHumanTrunkGuides.SHARE.anteriorAxillary;

  return [
    AutoMovieHumanTrunkShapes.key(
      ctx.fixed.crotch,
      st.groin,
      AutoMovieHumanTrunkShapes.CROTCH,
      S,
      share,
    ),

    // The buttock point's back at the buttock's depth over the hip breadth
    // (ANSUR II): the base reaches the gluteal mass's measured depth, so the
    // gluteal relief only adds what the base still lacks there. Without
    // this place the base's back ran through the crotch and the high hip,
    // far inside, and the relief's peaked profile carried the whole depth
    // as a cone with a folded band under it.
    AutoMovieHumanTrunkShapes.key(
      ctx.buttock,
      st.widths.buttock,
      AutoMovieHumanTrunkShapes.BUTTOCK,
      S,
      share,
    ),

    // No front place at the high hip: its tape fixes the girth there, and the
    // abdominal wall's front runs from the buttock row to the waist.
    {
      ...AutoMovieHumanTrunkShapes.key(
        h.highHip,
        st.widths.highHip,
        AutoMovieHumanTrunkShapes.HIGH_HIP,
        S,
        share,
      ),
      front: null,
    },
    AutoMovieHumanTrunkShapes.key(
      h.waist,
      st.widths.waist,
      AutoMovieHumanTrunkShapes.WAIST,
      S,
      share,
    ),
    AutoMovieHumanTrunkShapes.key(
      h.fold,
      st.widths.fold,
      AutoMovieHumanTrunkShapes.FOLD,
      S,
      share,
    ),
    AutoMovieHumanTrunkShapes.key(
      h.bust,
      st.widths.bust,
      AutoMovieHumanTrunkShapes.BUST,
      S,
      share,
    ),
    AutoMovieHumanTrunkShapes.key(
      ctx.axilla,
      AutoMovieHumanTrunkShapes.AXILLA_WIDTH * st.widths.bust,
      AutoMovieHumanTrunkShapes.AXILLA,
      S,
      st.anterior,
    ),
    {
      y: ctx.shoulderY,
      width: st.shoulderZ,
      middle: AutoMovieHumanTrunkShapes.SHOULDER.middle * S,
      front: AutoMovieHumanTrunkShapes.SHOULDER.front * S,
      back: AutoMovieHumanTrunkShapes.SHOULDER.back * S,
      squareFront: AutoMovieHumanTrunkShapes.SHOULDER.squareFront,
      squareBack: AutoMovieHumanTrunkShapes.SHOULDER.squareBack,
      anterior: share,
    },
    {
      y: ctx.seat.y,
      width: ctx.seat.width,
      middle: ctx.seat.middle,
      front: ctx.seat.front[0],
      back: ctx.seat.back[0],
      squareFront: AutoMovieHumanTrunkShapes.SHOULDER.squareFront,
      squareBack: AutoMovieHumanTrunkShapes.SHOULDER.squareBack,
      anterior: share,
    },
  ];
}
