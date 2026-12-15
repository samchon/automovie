import type { IAutoMovieHumanFootMalleolusWindow } from "@automovie/interface";

import { humanFootMalleolusWindowOf } from "../../../internal/foot/foot-malleolus-window/humanFootMalleolusWindowOf";

/**
 * Where a malleolus's relief window stands on the body's chain: the stations
 * and phases it covers, from the border's guide, the section's perimeter and
 * the malleolus's radius.
 *
 * The window is centred where the border's guide reaches the malleolus's
 * height (found by bisection over the turn fan's stations); its reach is
 * {@link AutoMovieHumanFootMalleolusBump.WINDOW} radii. In stations the reach
 * is the radius over the guide's pace (mm of guide per station there); in
 * phase it is the radius over the section's perimeter times a whole turn,
 * about the border's own phase. The right foot's phases are reversed.
 */
export namespace AutoMovieHumanFootMalleolusWindow {
  /** The place of a malleolus's window. */
  export function of(
    input: IAutoMovieHumanFootMalleolusWindow.IInput,
  ): IAutoMovieHumanFootMalleolusWindow.IPlace {
    return humanFootMalleolusWindowOf(input);
  }
}
