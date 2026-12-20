import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/**
 * A Navy pulling boat for a landing party.
 */
const LAUNCH: string =
  "the Peake boat, Woolwich Dockyard: 30 ft extreme, 8 ft 9 in beam, 3 ft 6 in deep, five thwarts 28 in apart and 7 in below the gunwale, ten oars double-banked, 38 cwt (A. A. Ackerman, 'Navy Boats', USNI Proceedings, June 1890; https://www.usni.org/magazines/proceedings/1890/june/navy-boats)";

/**
 * The band of each free dimension of a boat, by kind, with the source it was
 * read at; `AutoMovieArchetypeBoat.BANDS` is this table. A rowboat's and a
 * canoe's hull and mass are their read model's (`BOAT_MODELS`), not bands.
 */
export const BOAT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBoat.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBoat.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  rowboat: {},
  canoe: {
    seatHeight: AutoMovieArchetypeBand.metres(
      7 * AutoMovieArchetypeUnits.INCH,
      9 * AutoMovieArchetypeUnits.INCH,
      "Clipper Canoes, seats 7 to 9 in off the hull bottom (https://www.clippercanoes.com/pages/canoe-design)",
    ),
  },
  launch: {
    length: AutoMovieArchetypeBand.metres(
      360 * AutoMovieArchetypeUnits.INCH,
      360 * AutoMovieArchetypeUnits.INCH,
      LAUNCH,
    ),
    beam: AutoMovieArchetypeBand.metres(
      105 * AutoMovieArchetypeUnits.INCH,
      105 * AutoMovieArchetypeUnits.INCH,
      LAUNCH,
    ),
    depth: AutoMovieArchetypeBand.metres(
      42 * AutoMovieArchetypeUnits.INCH,
      42 * AutoMovieArchetypeUnits.INCH,
      LAUNCH,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      38 * 112 * AutoMovieArchetypeUnits.POUND,
      38 * 112 * AutoMovieArchetypeUnits.POUND,
      `${LAUNCH}; a hundredweight is 112 lb`,
    ),
  },
};
