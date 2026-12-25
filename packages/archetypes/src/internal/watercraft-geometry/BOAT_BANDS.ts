import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { noted } from "../authored-measures/noted";
import { BOAT_BLADE_BANDS } from "./BOAT_BLADE_BANDS";

/**
 * A Navy pulling boat for a landing party.
 */
const LAUNCH: IAutoMovieModelSource = {
  type: "web",
  title: "A. A. Ackerman, Navy Boats, USNI Proceedings, June 1890",
  address: "https://www.usni.org/magazines/proceedings/1890/june/navy-boats",
  reads: "the Peake boat, Woolwich Dockyard: 30 ft extreme, 8 ft 9 in beam, 3 ft 6 in deep, five thwarts 28 in apart and 7 in below the gunwale, ten oars double-banked, 38 cwt",
};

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
      Partial<Record<AutoMovieArchetypeBoat.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  rowboat: BOAT_BLADE_BANDS,
  canoe: {
    draft: AutoMovieArchetypeBand.value(
      "m",
      4 * AutoMovieArchetypeUnits.INCH,
      {
        type: "several",
        sources: [
          {
            type: "web",
            title: "Old Town Saranac 160",
            address: "https://oldtownwatercraft.johnsonoutdoors.com/us/shop/canoes/saranac-160-red",
            reads: "'Width at 4\" Waterline'",
          },
          {
            type: "web",
            title: "Wenonah Canak",
            address: "https://wenonah.com/Retired/Canak.aspx",
          },
        ],
        reads: "the makers' reference waterline, 4 in above the bottom, at which they state a canoe's waterline width; not a measured loaded draft",
      },
    ),
    seatHeight: AutoMovieArchetypeBand.metres(
      7 * AutoMovieArchetypeUnits.INCH,
      9 * AutoMovieArchetypeUnits.INCH,
      {
        type: "web",
        title: "Clipper Canoes, canoe design",
        address: "https://www.clippercanoes.com/pages/canoe-design",
        reads: "seats 7 to 9 in off the hull bottom",
      },
    ),
  },
  launch: {
    length: AutoMovieArchetypeBand.value(
      "m",
      360 * AutoMovieArchetypeUnits.INCH,
      LAUNCH,
    ),
    beam: AutoMovieArchetypeBand.value(
      "m",
      105 * AutoMovieArchetypeUnits.INCH,
      LAUNCH,
    ),
    depth: AutoMovieArchetypeBand.value(
      "m",
      42 * AutoMovieArchetypeUnits.INCH,
      LAUNCH,
    ),
    draft: AutoMovieArchetypeBand.value(
      "m",
      18 * AutoMovieArchetypeUnits.INCH,
      {
        type: "web",
        title: "British Military Powerboat Trust, 32 ft naval cutter",
        address: "https://bmpt.org.uk/pnbpt_historic_boats/32-Ft-Naval-Cutter/index.htm",
        reads: "a draft of 18 in, on a boat of the size of the Peake boat, whose own draft is not given",
      },
    ),
    mass: AutoMovieArchetypeBand.value(
      "kg",
      38 * 112 * AutoMovieArchetypeUnits.POUND,
      noted(LAUNCH, "a hundredweight is 112 lb"),
    ),
  },
};
