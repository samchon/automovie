import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { MIRROR_BOBRICK } from "./MIRROR_BOBRICK";
import { MIRROR_IKORNNES } from "./MIRROR_IKORNNES";

/** The band of each free dimension, by kind. */
export const MIRROR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeMirror.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeMirror.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  wall: {
    frame: AutoMovieArchetypeBand.metres(
      0.75 * AutoMovieArchetypeUnits.INCH,
      0.75 * AutoMovieArchetypeUnits.INCH,
      MIRROR_BOBRICK,
    ),
    offset: AutoMovieArchetypeBand.metres(
      0.75 * AutoMovieArchetypeUnits.INCH,
      0.75 * AutoMovieArchetypeUnits.INCH,
      MIRROR_BOBRICK,
    ),
  },
  cheval: {
    width: AutoMovieArchetypeBand.metres(
      52 * AutoMovieArchetypeUnits.CENTIMETRE,
      52 * AutoMovieArchetypeUnits.CENTIMETRE,
      MIRROR_IKORNNES,
    ),
    height: AutoMovieArchetypeBand.metres(
      167 * AutoMovieArchetypeUnits.CENTIMETRE,
      167 * AutoMovieArchetypeUnits.CENTIMETRE,
      MIRROR_IKORNNES,
    ),
    depth: AutoMovieArchetypeBand.metres(
      52 * AutoMovieArchetypeUnits.CENTIMETRE,
      52 * AutoMovieArchetypeUnits.CENTIMETRE,
      MIRROR_IKORNNES,
    ),
  },
};
