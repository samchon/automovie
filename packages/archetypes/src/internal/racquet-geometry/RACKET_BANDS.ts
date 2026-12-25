import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { noted } from "../authored-measures/noted";
import { together } from "../authored-measures/together";
import { RACKET_ITF_SOURCE } from "./RACKET_ITF_SOURCE";

/**
 * Butterfly's blade and its handles.
 */
const RACKET_BUTTERFLY_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Butterfly, blade specifications",
      address: "https://www.butterflyonline.com/butterfly-blade-specifications",
    },
    {
      type: "web",
      title: "Table Tennis Store, Butterfly Timo Boll ALC",
      address: "https://tabletennisstore.us/products/butterfly-timo-boll-alc-offensive-table-tennis-blade",
    },
  ],
  reads: "a 157 x 150 mm blade, a 100 x 22 to 24 mm handle, 84 to 86 g",
};

/**
 * A maker's tennis racket.
 */
const RACKET_BABOLAT_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Babolat Pure Drive Gen11, 685 mm long, a 645 cm2 head, 300 g +/- 7 unstrung",
  address: "https://www.babolat.com/us/pure-drive-gen11-unstrung/100-101552.html",
};

/** The range of each dimension that a maker or a rule gives one, by kind. */
export const RACKET_BANDS: Readonly<
  Record<
    AutoMovieArchetypeRacket.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeRacket.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>
  >
> = {
  tennis: {
    length: AutoMovieArchetypeBand.metres(
      0.685,
      0.737,
      together(
      RACKET_BABOLAT_SOURCE,
      noted(RACKET_ITF_SOURCE, "at most 73.7 cm long"),
    ),
    ),
    ruleWidth: AutoMovieArchetypeBand.value(
      "m",
      0.292,
      noted(RACKET_ITF_SOURCE, "the hitting surface at most 29.2 cm wide"),
    ),
    ruleLength: AutoMovieArchetypeBand.value(
      "m",
      0.394,
      noted(RACKET_ITF_SOURCE, "the hitting surface at most 39.4 cm long"),
    ),
    gripCircumference: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.INCH,
      4.5 * AutoMovieArchetypeUnits.INCH,
      {
        type: "web",
        title: "Babolat Pure Drive Lite",
        address: "https://tennisracquets.com/products/babolat-pure-drive-lite-tennis-racquet",
        reads: "grip sizes 4 to 4 1/2 in round",
      },
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.293, 0.307, RACKET_BABOLAT_SOURCE),
  },
  badminton: {
    length: AutoMovieArchetypeBand.metres(
      0.673,
      0.677,
      {
        type: "web",
        title: "Yonex Astrox 10DG, 675 mm +/- 2",
        address: "https://www.badmintonbay.com/yonex-astrox-10dg-navy-turquoise-4ug5-badminton-racket.html",
        reads: "inside the BWF Law 4.1's 680 mm",
      },
    ),
    gripCircumference: AutoMovieArchetypeBand.metres(
      0.08,
      0.084,
      {
        type: "web",
        title: "Yonex Astrox 10DG",
        address: "https://www.badmintonbay.com/yonex-astrox-10dg-navy-turquoise-4ug5-badminton-racket.html",
        reads: "a G5 grip, 80 to 84 mm round",
      },
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.08,
      0.0899,
      {
        type: "web",
        title: "Yonex Astrox 100 Tour Kurenai",
        address: "https://centralsports.co.uk/products/yonex-astrox-100-tour-kurenai",
        reads: "weight grades 4U, 80 to 84.9 g, and 3U, 85 to 89.9 g",
      },
    ),
  },
  squash: {},
  tableTennis: {
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.022,
      0.024,
      RACKET_BUTTERFLY_SOURCE,
    ),
  },
  padel: {},
};
