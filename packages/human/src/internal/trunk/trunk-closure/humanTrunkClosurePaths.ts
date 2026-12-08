import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkInputs,
  IAutoMovieHumanTrunkSection,
  IAutoMovieHumanTrunkState,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkFeaturesBreasts } from "../trunk-features/humanTrunkFeaturesBreasts";
import { humanTrunkKeysColumn } from "../trunk-keys/humanTrunkKeysColumn";
import { humanTrunkKeysHeights } from "../trunk-keys/humanTrunkKeysHeights";
import { humanTrunkKeysSites } from "../trunk-keys/humanTrunkKeysSites";
import { humanTrunkPathsBackNeckToWaist } from "../trunk-paths/humanTrunkPathsBackNeckToWaist";
import { humanTrunkPathsPoint } from "../trunk-paths/humanTrunkPathsPoint";
import { humanTrunkPathsSideNeckToBust } from "../trunk-paths/humanTrunkPathsSideNeckToBust";
import { humanTrunkSolveBisect } from "../trunk-solve/humanTrunkSolveBisect";
import { humanTrunkClosureOptional } from "./humanTrunkClosureOptional";

/**
 * Move each landmark a path owns until the path reads its input.
 *
 * @param ctx The context.
 * @param st The state, whose landmarks are moved.
 */
export function humanTrunkClosurePaths(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): void {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  function column(): IAutoMovieHumanTrunkColumn.IColumn {
    return humanTrunkKeysColumn(ctx, st);
  }
  function breasts(
    col: IAutoMovieHumanTrunkColumn.IColumn,
  ): IAutoMovieLoftRelief[] {
    return humanTrunkClosureOptional(
      "trunk.breast",
      (): IAutoMovieLoftRelief[] =>
        humanTrunkFeaturesBreasts(col, humanTrunkKeysSites(ctx, st, col)),
    );
  }

  // Neck to waist: the waist moves down as the back's length grows.
  st.waist = humanTrunkSolveBisect(
    ctx.buttock + 0.1 * ctx.span,
    ctx.axilla - 0.25 * ctx.span,
    (y: number): number => {
      st.waist = y;
      const waist: number = humanTrunkKeysHeights(ctx, st).waist;

      return (
        humanTrunkPathsBackNeckToWaist(
          column(),
          waist,
          ctx.cervicale,
        ) - inputs.neckToWaist
      );
    },
    -1,
  );

  // Shoulder to apex: the bust point moves down as the front's length grows.
  st.bust = humanTrunkSolveBisect(
    humanTrunkKeysHeights(ctx, st).fold + 0.02 * ctx.span,
    ctx.axilla - 0.04 * ctx.span,
    (y: number): number => {
      st.bust = y;
      const col: IAutoMovieHumanTrunkColumn.IColumn = column();
      const reliefs: IAutoMovieLoftRelief[] = breasts(col);
      const s: IAutoMovieHumanTrunkSection = col.at(
        humanTrunkKeysHeights(ctx, st).bust,
      );
      const lateral: number = Math.min(0.8 * s.width, inputs.bustSpan / 2);
      const point: [number, number, number] =
        humanTrunkPathsPoint(s, reliefs, lateral, "front");

      return (
        humanTrunkPathsSideNeckToBust(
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
