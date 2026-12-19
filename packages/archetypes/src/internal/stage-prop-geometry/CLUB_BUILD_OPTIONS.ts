import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { CLUB_BUILD_BANDS } from "./CLUB_BUILD_BANDS";

/**
 * Every kind of club as one option, so a draw of one kind refuses a dimension
 * that only another kind has.
 */
export const CLUB_BUILD_OPTIONS: Readonly<
  Record<
    AutoMovieArchetypeClub.Kind,
    IAutoMovieModelOption<AutoMovieArchetypeClub.Dimension>
  >
> = {
  bat: { bands: CLUB_BUILD_BANDS.bat },
  baton: { bands: CLUB_BUILD_BANDS.baton },
};
