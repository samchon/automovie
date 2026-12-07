import type {
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkState,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkGroinWidth } from "../trunk-groin-width/humanTrunkGroinWidth";
import { humanTrunkClosureGirthAt } from "./humanTrunkClosureGirthAt";

/**
 * The crotch key's half width, from the thigh tape when the leg gives its ratio.
 *
 * @param ctx The context.
 * @param st The state.
 * @returns The half width, mm.
 */
export function humanTrunkClosureGroin(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): number {
  return humanTrunkGroinWidth({
    buttock: st.widths.buttock,
    thigh: ctx.fixed.thigh,
    ratio: ctx.fixed.groinRatio,
    girth: (w: number): number => {
      st.groin = w;

      return humanTrunkClosureGirthAt(
        ctx,
        st,
        ctx.fixed.crotch,
        (): IAutoMovieLoftRelief[] => [],
      );
    },
  });
}
