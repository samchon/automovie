import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";

/** No window covering kind has a sourced sampling range. */
export const WINDOW_COVERING_BANDS: Readonly<{
  curtain: Readonly<
    Partial<Record<AutoMovieArchetypeWindowCovering.CurtainDimension, IAutoMovieModelBand>>
  >;
  curtainPanel: Readonly<
    Partial<Record<AutoMovieArchetypeWindowCovering.CurtainPanelDimension, IAutoMovieModelBand>>
  >;
  blinds: Readonly<
    Partial<Record<AutoMovieArchetypeWindowCovering.BlindsDimension, IAutoMovieModelBand>>
  >;
}> = {
  curtain: {},
  curtainPanel: {},
  blinds: {},
};
