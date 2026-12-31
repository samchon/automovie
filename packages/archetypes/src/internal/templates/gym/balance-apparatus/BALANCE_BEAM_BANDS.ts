import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeBalanceBeam } from "../../../../templates/gym/AutoMovieArchetypeBalanceBeam";

/**
 * World Gymnastics Apparatus Norms, WAG 3, balance beam measurements.
 */
const BALANCE_BEAM_NORMS_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Gymnastics Apparatus Norms, WAG 3 §2.1",
  address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf",
};

/** The balance beam's competition tolerances. */
export const BALANCE_BEAM_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeBalanceBeam.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeDraw.band("m", 4.99, 5.01, BALANCE_BEAM_NORMS_SOURCE),
  height: AutoMovieArchetypeDraw.band("m", 1.24, 1.26, BALANCE_BEAM_NORMS_SOURCE),
  width: AutoMovieArchetypeDraw.band("m", 0.095, 0.105, BALANCE_BEAM_NORMS_SOURCE),
  sectionWidth: AutoMovieArchetypeDraw.band("m", 
    0.125,
    0.135,
    BALANCE_BEAM_NORMS_SOURCE,
  ),
  sectionDepth: AutoMovieArchetypeDraw.band("m", 
    0.155,
    0.165,
    BALANCE_BEAM_NORMS_SOURCE,
  ),
};
