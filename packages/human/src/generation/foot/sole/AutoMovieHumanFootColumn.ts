import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { humanFootColumnCentre } from "../../../internal/foot/foot-column/humanFootColumnCentre";

/**
 * The malleoli on the ankle's column: a border's plan place is the column's
 * law of height (`AutoMovieHumanFootColumnLaw`). The medial malleolus stands
 * at 1.1 lateral malleolus heights (Gray).
 */
export namespace AutoMovieHumanFootColumn {
  /**
   * A border's place on the column's law at a height in lateral malleolus
   * heights: its malleolus's centre.
   *
   * @param which The border.
   * @param frame The foot's frame.
   * @param height Height in lateral malleolus heights.
   * @returns The place, world mm.
   */
  export function centre(
    which: "lateral" | "medial",
    frame: IAutoMovieHumanFootFrame.IFrame,
    height: number,
  ): AutoMovieVector3Tuple {
    return humanFootColumnCentre(which, frame, height);
  }
}
