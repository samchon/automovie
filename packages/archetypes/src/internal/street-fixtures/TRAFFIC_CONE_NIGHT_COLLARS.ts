import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";

/**
 * The two retroreflective bands of a cone of 28 to 36 in, from the tip down:
 * 6 in and 4 in high, 2 in apart, the upper one 3 1/2 in below the tip, the
 * middle of the 3 to 4 in that the manual allows.
 *
 * @reference [2009 MUTCD Figure 6F-7](https://mutcd.fhwa.dot.gov/HTM/2009/part6/fig6f_07_longdesc.htm):
 *   retroreflective collar heights and spacing on 28 to 36 in traffic cones
 */
export const TRAFFIC_CONE_NIGHT_COLLARS: readonly AutoMovieArchetypeTrafficCone.ICollar[] = [
  {
    below: 3.5 * AutoMovieArchetypeUnits.INCH,
    height: 6 * AutoMovieArchetypeUnits.INCH,
  },
  {
    below: 11.5 * AutoMovieArchetypeUnits.INCH,
    height: 4 * AutoMovieArchetypeUnits.INCH,
  },
];
