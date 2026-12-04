import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkInputs, IAutoMovieHumanTrunkSection, IAutoMovieHumanTrunkState, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatures } from "../../../generation/AutoMovieHumanTrunkFeatures";
import { AutoMovieHumanTrunkKeys } from "../../../generation/AutoMovieHumanTrunkKeys";
import { AutoMovieHumanTrunkPaths } from "../../../generation/AutoMovieHumanTrunkPaths";
import { AutoMovieHumanTrunkSolve } from "../../../generation/AutoMovieHumanTrunkSolve";

import { optional } from "./optional";

export function paths(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): void {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  function column(): IAutoMovieHumanTrunkColumn.IColumn {
    return AutoMovieHumanTrunkKeys.column(ctx, st);
  }
  function breasts(
    col: IAutoMovieHumanTrunkColumn.IColumn,
  ): IAutoMovieLoftRelief[] {
    return optional("trunk.breast", (): IAutoMovieLoftRelief[] =>
      AutoMovieHumanTrunkFeatures.breasts(
        col,
        AutoMovieHumanTrunkKeys.sites(ctx, st, col),
      ),
    );
  }

  // Neck to waist: the waist moves down as the back's length grows.
  st.waist = AutoMovieHumanTrunkSolve.bisect(
    ctx.buttock + 0.1 * ctx.span,
    ctx.axilla - 0.25 * ctx.span,
    (y: number): number => {
      st.waist = y;
      const waist: number = AutoMovieHumanTrunkKeys.heights(ctx, st).waist;

      return (
        AutoMovieHumanTrunkPaths.backNeckToWaist(
          column(),
          waist,
          ctx.cervicale,
        ) - inputs.neckToWaist
      );
    },
    -1,
  );

  // Shoulder to apex: the bust point moves down as the front's length grows.
  st.bust = AutoMovieHumanTrunkSolve.bisect(
    AutoMovieHumanTrunkKeys.heights(ctx, st).fold + 0.02 * ctx.span,
    ctx.axilla - 0.04 * ctx.span,
    (y: number): number => {
      st.bust = y;
      const col: IAutoMovieHumanTrunkColumn.IColumn = column();
      const reliefs: IAutoMovieLoftRelief[] = breasts(col);
      const s: IAutoMovieHumanTrunkSection = col.at(
        AutoMovieHumanTrunkKeys.heights(ctx, st).bust,
      );
      const lateral: number = Math.min(0.8 * s.width, inputs.bustSpan / 2);
      const point: [number, number, number] =
        AutoMovieHumanTrunkPaths.point(s, reliefs, lateral, "front");

      return (
        AutoMovieHumanTrunkPaths.sideNeckToBust(
          col,
          reliefs,
          ctx.seat.side,
          point,
        ) - inputs.shoulderToApex
      );
    },
    -1,
  );

  // The shoulder points stand on the biacromial breadth, the acromia
  // projected to the skin (ISO 8559-1 3.1.1), set at the start; the across
  // back path over them is a reading of the skin, not a solve. The
  // anterior folds keep the start's population share: no input fixes the
  // armpit's front fold points, which ISO 8559-1 3.1.13 sets by a rule
  // pressed under the arm.
}
