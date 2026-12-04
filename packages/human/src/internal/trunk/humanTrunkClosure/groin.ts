import type { IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkState, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkGroinWidth } from "../../../generation/AutoMovieHumanTrunkGroinWidth";

import { girthAt } from "./girthAt";

export function groin(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): number {
  return AutoMovieHumanTrunkGroinWidth.width({
    buttock: st.widths.buttock,
    thigh: ctx.fixed.thigh,
    ratio: ctx.fixed.groinRatio,
    girth: (w: number): number => {
      st.groin = w;

      return girthAt(
        ctx,
        st,
        ctx.fixed.crotch,
        (): IAutoMovieLoftRelief[] => [],
      );
    },
  });
}
