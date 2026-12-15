import type { IAutoMovieHumanFootWebLine } from "@automovie/interface";

import { humanFootWebLineOf } from "../../../internal/foot/foot-web-line/humanFootWebLineOf";

/**
 * The line of the toes' webs and the fan of section planes that starts on it.
 *
 * The body's first section is the oblique plane along the clefts' line: the
 * line fitted in plan through every cleft moved one margin radius back (half
 * the forefoot's depth under its crest there), so each web's crest lands on its
 * cleft. From that ring the planes turn about a vertical line beyond the
 * lateral border (the yaw fan) until square to the foot, and then about the
 * horizontal lateral axis through that line's top up to the horizontal ankle
 * ring (the turn fan); every plane meets every other only outside the foot.
 * This piece fixes the two axes, the levers and the stations; the planes
 * themselves are `AutoMovieHumanFootFan`.
 */
export namespace AutoMovieHumanFootWebLine {
  /** The web line of a foot. */
  export function of(
    input: IAutoMovieHumanFootWebLine.IInput,
  ): IAutoMovieHumanFootWebLine.IWebLine {
    return humanFootWebLineOf(input);
  }
}
