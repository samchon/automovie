import { AutoMovieCoreLoftSectionNative } from "@automovie/core";
import type { IAutoMovieHumanHeadSectionConstraints } from "@automovie/interface";

import { humanCalibratedSection } from "../../result/humanCalibratedSection";

/**
 * Radius of the engine-owned original section; no validity fallback changes
 * its shape. The engine reader refuses a failed section or an unread phase.
 */
export function humanHeadSectionConstraintsRadius(
  extents: IAutoMovieHumanHeadSectionConstraints.Extents,
  shoulders: IAutoMovieHumanHeadSectionConstraints.Extents,
  angle: number,
): number {
  return humanCalibratedSection(AutoMovieCoreLoftSectionNative.value({
    extents,
    shoulders,
  }))(angle);
}
