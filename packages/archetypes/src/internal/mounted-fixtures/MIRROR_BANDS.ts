import type { IAutoMovieModelValue } from "@automovie/interface";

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
      Partial<Record<AutoMovieArchetypeMirror.Dimension, IAutoMovieModelValue>>
    >
  >
> = {
  wall: {
    frame: AutoMovieArchetypeBand.value(
      "m",
      0.75 * AutoMovieArchetypeUnits.INCH,
      MIRROR_BOBRICK,
    ),
    offset: AutoMovieArchetypeBand.value(
      "m",
      0.75 * AutoMovieArchetypeUnits.INCH,
      MIRROR_BOBRICK,
    ),
  },
  cheval: {
    width: AutoMovieArchetypeBand.value(
      "m",
      52 * AutoMovieArchetypeUnits.CENTIMETRE,
      MIRROR_IKORNNES,
    ),
    height: AutoMovieArchetypeBand.value(
      "m",
      167 * AutoMovieArchetypeUnits.CENTIMETRE,
      MIRROR_IKORNNES,
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      52 * AutoMovieArchetypeUnits.CENTIMETRE,
      MIRROR_IKORNNES,
    ),
  },
};
