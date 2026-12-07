import type { IAutoMovieHumanLegSectionRows } from "@automovie/interface";

import { HUMAN_LEG_SECTION_ROWS_GUIDES } from "../leg-section-rows/HUMAN_LEG_SECTION_ROWS_GUIDES";

/** Section angles of the guides, radians. */
export const HUMAN_LEG_GUIDES_ANGLES: readonly number[] =
  HUMAN_LEG_SECTION_ROWS_GUIDES.map(
    (g: IAutoMovieHumanLegSectionRows.IGuide): number => g.angle,
  );
