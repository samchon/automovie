import type {
  IAutoMovieHumanLegGuides,
  IAutoMovieHumanLegStations,
} from "@automovie/interface";

import { HUMAN_LEG_GUIDES_ANGLES } from "../../internal/leg/leg-guides/HUMAN_LEG_GUIDES_ANGLES";
import { humanLegGuidesShape } from "../../internal/leg/leg-guides/humanLegGuidesShape";

/**
 * The leg's eight guides and eight sectors composed: at any station the guides'
 * jets (radius, tangent and curvature in the section angle) and the sectors'
 * fullness, each carried along the whole leg from the thigh's and the shank's
 * landmark rows by the natural cubic spline, so a section's guide or sector
 * crosses the knee without a seam of its own.
 *
 * The guides stand at 0, 45, ..., 315 degrees; sector `j` follows guide `j`.
 */
export namespace AutoMovieHumanLegGuides {
  /** Section angles of the guides, radians. */
  export const ANGLES = HUMAN_LEG_GUIDES_ANGLES;

  /**
   * The section's guides and fullness along the leg.
   *
   * @param bones The joints' heights, which place the landmark rows.
   * @param ends The neighbours' rings, each the first or last row of every
   *   guide and sector.
   * @returns The shape at a station, in units of the section's girth over 2 pi.
   */
  export function shape(
    bones: IAutoMovieHumanLegStations.IBones,
    ends: IAutoMovieHumanLegGuides.IEnds | undefined = undefined,
  ): IAutoMovieHumanLegGuides.ShapeResult {
    return humanLegGuidesShape(bones, ends);
  }
}
