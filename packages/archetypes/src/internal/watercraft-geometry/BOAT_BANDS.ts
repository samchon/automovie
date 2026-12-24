import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_BLADE_BANDS } from "./BOAT_BLADE_BANDS";

/**
 * A Navy pulling boat for a landing party.
 */
const LAUNCH: string =
  "the Peake boat, Woolwich Dockyard: 30 ft extreme, 8 ft 9 in beam, 3 ft 6 in deep, five thwarts 28 in apart and 7 in below the gunwale, ten oars double-banked, 38 cwt (A. A. Ackerman, 'Navy Boats', USNI Proceedings, June 1890; https://www.usni.org/magazines/proceedings/1890/june/navy-boats)";

/**
 * The band of each free dimension of a boat, by kind, with the source it was
 * read at; `AutoMovieArchetypeBoat.BANDS` is this table. A rowboat's and a
 * canoe's hull and mass are their read model's (`BOAT_MODELS`), not bands; a
 * rowboat's blades are bands for a hull that no model gives them.
 */
export const BOAT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBoat.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBoat.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  rowboat: BOAT_BLADE_BANDS,
  canoe: {
    draft: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.INCH,
      4 * AutoMovieArchetypeUnits.INCH,
      "the makers' reference waterline, 4 in above the bottom, at which they state a canoe's waterline width; not a measured loaded draft (Old Town Saranac 160, 'Width at 4\" Waterline', https://oldtownwatercraft.johnsonoutdoors.com/us/shop/canoes/saranac-160-red; Wenonah Canak, https://wenonah.com/Retired/Canak.aspx)",
    ),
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
    draft: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      18 * AutoMovieArchetypeUnits.INCH,
      "the Royal Navy 32 ft cutter, a boat of the Peake boat's size, whose own draft is not given: 18 in (https://bmpt.org.uk/pnbpt_historic_boats/32-Ft-Naval-Cutter/index.htm)",
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      38 * 112 * AutoMovieArchetypeUnits.POUND,
      38 * 112 * AutoMovieArchetypeUnits.POUND,
      `${LAUNCH}; a hundredweight is 112 lb`,
    ),
  },
};
