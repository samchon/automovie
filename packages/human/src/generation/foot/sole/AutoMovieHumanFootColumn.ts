import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

import { humanFootColumnCentre } from "../../../internal/foot/foot-column/humanFootColumnCentre";
import { humanFootColumnKnots } from "../../../internal/foot/foot-column/humanFootColumnKnots";

/**
 * The two borders up the ankle's column, one rule over two knot tables: a
 * border's plan place is the column's law of height
 * (`AutoMovieHumanFootColumnLaw`) through its region's knots, and the guide
 * reads each knot at its own height on that law.
 *
 * - lateral: from the branch where the extreme leaves the heel's wall to the
 *   ankle ring, past the lateral malleolus (shares 0.75 to 1), centred on the
 *   lateral malleolus, whose height is the lateral malleolus height input.
 *   Between the heel's wall (its last knot at share 0.65) and the malleolus the
 *   sections' lateral extreme changes bone: at the change it is the corner
 *   where the two prominences' outlines cross, a place the skin does not
 *   follow, since the skin spans taut from one prominence to the other. The
 *   guide therefore has no knot at the change (the references' extreme at share
 *   0.7, `[0.1794, 0.7559, 0.1527, 0.5386]`, a step back along the foot between
 *   two steps forward): the station spline bridges the two prominences from
 *   their own knots.
 * - medial: from the navicular to the ankle ring, past the medial malleolus
 *   (shares 0.7 to 1), centred on the medial malleolus, which stands at 1.1
 *   lateral malleolus heights (Gray).
 *
 * The knots are `[share, a, u, y / L, y / H]`, reference medians awaiting a
 * published value.
 */
export namespace AutoMovieHumanFootColumn {
  /**
   * A border's knots as world points, front to back, read in the fan's own
   * planes (`AutoMovieHumanFootGuide.fanned`) at their places on the column's
   * law.
   *
   * @param which The border.
   * @param frame The foot's frame.
   * @param line The web line.
   * @returns The knots.
   */
  export function knots(
    which: "lateral" | "medial",
    frame: IAutoMovieHumanFootFrame.IFrame,
    line: IAutoMovieHumanFootWebLine.IWebLine,
  ): AutoMovieVector3Tuple[] {
    return humanFootColumnKnots(which, frame, line);
  }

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
