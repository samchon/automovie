import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { BALANCE_BEAM_NORMS_SOURCE } from "./BALANCE_BEAM_NORMS_SOURCE";

/** The balance beam's competition tolerances. */
export const BALANCE_BEAM_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeBalanceBeam.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(4.99, 5.01, BALANCE_BEAM_NORMS_SOURCE),
  height: AutoMovieArchetypeBand.metres(1.24, 1.26, BALANCE_BEAM_NORMS_SOURCE),
  width: AutoMovieArchetypeBand.metres(0.095, 0.105, BALANCE_BEAM_NORMS_SOURCE),
  sectionWidth: AutoMovieArchetypeBand.metres(
    0.125,
    0.135,
    BALANCE_BEAM_NORMS_SOURCE,
  ),
  sectionDepth: AutoMovieArchetypeBand.metres(
    0.155,
    0.165,
    BALANCE_BEAM_NORMS_SOURCE,
  ),
};
