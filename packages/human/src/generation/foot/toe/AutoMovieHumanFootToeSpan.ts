import type { IAutoMovieHumanFootToeSpan } from "@automovie/interface";

import { humanFootToeSpanOf } from "../../../internal/digit/foot-toe-span/humanFootToeSpanOf";
import type { IHumanNailPlateParams } from "../../../internal/limbs/nails/IHumanNailPlateParams";

/**
 * A toe laid on its line from its metatarsal head to its apex: its breadth
 * ({@link AutoMovieHumanFootToeBreadth}), where its tip closes
 * ({@link AutoMovieHumanFootToeCap}) and where its own sections start
 * ({@link AutoMovieHumanFootToeRoot}), composed into the sizes the toe's chain
 * is built from.
 */
export namespace AutoMovieHumanFootToeSpan {
  /** A toe's span. */
  export function of(
    input: IAutoMovieHumanFootToeSpan.IInput,
    params?: IHumanNailPlateParams,
  ): IAutoMovieHumanFootToeSpan.IToe {
    return humanFootToeSpanOf(input, params);
  }
}
