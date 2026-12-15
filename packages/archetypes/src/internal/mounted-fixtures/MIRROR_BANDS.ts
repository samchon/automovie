import type { AutoMovieArchetypeMirror } from "../../architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { MIRROR_ADA } from "./MIRROR_ADA";
import { MIRROR_BOBRICK } from "./MIRROR_BOBRICK";
import { MIRROR_IKORNNES } from "./MIRROR_IKORNNES";

/** The band of each free dimension, by kind. */
export const MIRROR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeMirror.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeMirror.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  wall: {
    bottom: AutoMovieArchetypeBand.metres(
      40 * AutoMovieArchetypeUnits.INCH,
      40 * AutoMovieArchetypeUnits.INCH,
      MIRROR_ADA,
    ),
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
    mass: AutoMovieArchetypeBand.of(
      "kg",
      4,
      15,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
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
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      12,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
