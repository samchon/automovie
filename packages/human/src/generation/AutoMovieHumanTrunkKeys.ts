import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkInputs,
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkKeys,
  IAutoMovieHumanTrunkState,
} from "@automovie/interface";

import { AutoMovieHumanTrunkColumn } from "./AutoMovieHumanTrunkColumn";
import { AutoMovieHumanTrunkGuides } from "./AutoMovieHumanTrunkGuides";
import { AutoMovieHumanTrunkLandmarks } from "./AutoMovieHumanTrunkLandmarks";
import { AutoMovieHumanTrunkShapes } from "./AutoMovieHumanTrunkShapes";

/**
 * The column of a solve's state: the landmark heights the paths move, the
 * keys at the landmark stations, the column through them and what the
 * features stand on. A function of the context and the state alone.
 */
export namespace AutoMovieHumanTrunkKeys {
  /**
   * The landmark heights, kept apart so the sections stay ordered: the waist
   * between the buttock and the axilla, the fold under the bust point by the
   * breast's lower pole, and the high hip midway.
   *
   * @param ctx The context.
   * @param st The state.
   * @returns The waist, fold, bust and high hip heights, mm.
   */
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

  /**
   * The column's keys at the landmark stations.
   *
   * @param ctx The context.
   * @param st The state.
   * @returns The keys by rising height, from the crotch to the neck's ring.
   */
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

  /**
   * The column of a state.
   *
   * @param ctx The context.
   * @param st The state.
   * @returns The column.
   */
  export function column(
    ctx: IAutoMovieHumanTrunkContext,
    st: IAutoMovieHumanTrunkState,
  ): IAutoMovieHumanTrunkColumn.IColumn {
    return AutoMovieHumanTrunkColumn.create(
      keys(ctx, st),
      ctx.fixed.crotch,
      ctx.soft,
    );
  }

  /**
   * What the features stand on, for a state and its column.
   *
   * @param ctx The context.
   * @param st The state.
   * @param col The column.
   * @returns The landmark heights and the tapes that size the features.
   */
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
}
