import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * A Bilco Type S hatch's sizes, metres and degrees, from the maker's sheet: the
 * opening's `width` from the ladder's side to the hinge and `length` along the
 * hinge, "36 x 30" as "(width x length)", Bilco's guide specifications saying
 * "Length denotes hinge side"; the curb's `curb` height, "12" (305mm) in
 * height", and `wall` thickness, the section's 2 1/4 in (57 mm) either side of
 * the opening; the cover's `cover` thickness, its "1" (25.4mm) concealed
 * fiberglass insulation"; and the cover's `swing`, the section's 70 degrees
 * open.
 */
export const HATCH_DATA_HATCH: Readonly<AutoMovieArchetypeHatch.IBuild> = {
  color: "#8c3b22",
  width: 36 * AutoMovieArchetypeUnits.INCH,
  length: 30 * AutoMovieArchetypeUnits.INCH,
  curb: 12 * AutoMovieArchetypeUnits.INCH,
  wall: 2.25 * AutoMovieArchetypeUnits.INCH,
  cover: 1 * AutoMovieArchetypeUnits.INCH,
  swing: 70,
};
