import type { IAutoMovieViewSection } from "@automovie/interface";

import { geometryFault as readGeometryFault } from "../../internal/conic/engineViewSectionConic/geometryFault";

/** Diagnoses the actual conic/G2 source. */
export namespace AutoMovieGeometryViewSectionConic {
  /** Actual geometry diagnostic for source-only or measured sections. */
  export function geometryFault(
    section: Pick<IAutoMovieViewSection.ISection, "conics" | "box">,
  ): string | null {
    return readGeometryFault(section);
  }
}
