import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Each kind's standard sizes with the outside frame width and height
 * each gives, metres, as specified by the maker: Bobrick B-290's for a wall mirror; a
 * standing mirror has one read model.
 */
export const MIRROR_SIZES = {
  wall: {
    "18x30": {
      width: 18 * AutoMovieArchetypeUnits.INCH,
      height: 30 * AutoMovieArchetypeUnits.INCH,
    },
    "18x36": {
      width: 18 * AutoMovieArchetypeUnits.INCH,
      height: 36 * AutoMovieArchetypeUnits.INCH,
    },
    "24x30": {
      width: 24 * AutoMovieArchetypeUnits.INCH,
      height: 30 * AutoMovieArchetypeUnits.INCH,
    },
    "24x36": {
      width: 24 * AutoMovieArchetypeUnits.INCH,
      height: 36 * AutoMovieArchetypeUnits.INCH,
    },
    "24x48": {
      width: 24 * AutoMovieArchetypeUnits.INCH,
      height: 48 * AutoMovieArchetypeUnits.INCH,
    },
    "24x60": {
      width: 24 * AutoMovieArchetypeUnits.INCH,
      height: 60 * AutoMovieArchetypeUnits.INCH,
    },
    "24x72": {
      width: 24 * AutoMovieArchetypeUnits.INCH,
      height: 72 * AutoMovieArchetypeUnits.INCH,
    },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeMirror.Kind,
      Readonly<
        Record<
          string,
          Readonly<
            Partial<Record<AutoMovieArchetypeMirror.Dimension, number>>
          >
        >
      >
    >
  >
>;
