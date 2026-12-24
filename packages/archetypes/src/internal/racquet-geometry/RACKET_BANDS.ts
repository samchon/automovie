import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { RACKET_ITF_SOURCE } from "./RACKET_ITF_SOURCE";

/**
 * Manufacturer mass for the padel model.
 */
const RACKET_HEAD_SOURCE: string = "HEAD Gravity Motion 2027, 360 g (https://www.head.com/en_US/product/gravity-motion-2027-224027)";

/**
 * Butterfly's blade sizes.
 */
const RACKET_BUTTERFLY_SOURCE: string = "Butterfly Timo Boll ALC, a 157 x 150 mm blade, a 100 x 22 to 24 mm handle, 84 to 86 g (https://www.butterflyonline.com/butterfly-blade-specifications, https://tabletennisstore.us/products/butterfly-timo-boll-alc-offensive-table-tennis-blade)";

/**
 * A maker's tennis racket.
 */
const RACKET_BABOLAT_SOURCE: string = "Babolat Pure Drive Gen11, 685 mm long, a 645 cm2 head, 300 g +/- 7 unstrung (https://www.babolat.com/us/pure-drive-gen11-unstrung/100-101552.html)";

/** The band of each dimension a maker publishes, by kind. */
export const RACKET_BANDS: Readonly<
  Record<
    AutoMovieArchetypeRacket.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeRacket.Dimension, IAutoMovieModelBand>>>
  >
> = {
  tennis: {
    length: AutoMovieArchetypeBand.metres(
      0.685,
      0.737,
      `${RACKET_BABOLAT_SOURCE}, to ${RACKET_ITF_SOURCE}: at most 73.7 cm long`,
    ),
    headArea: AutoMovieArchetypeBand.of(
      "m2",
      0.0645,
      0.0645,
      RACKET_BABOLAT_SOURCE,
    ),
    ruleWidth: AutoMovieArchetypeBand.metres(
      0.292,
      0.292,
      `${RACKET_ITF_SOURCE}: the hitting surface at most 29.2 cm wide`,
    ),
    ruleLength: AutoMovieArchetypeBand.metres(
      0.394,
      0.394,
      `${RACKET_ITF_SOURCE}: the hitting surface at most 39.4 cm long`,
    ),
    gripCircumference: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.INCH,
      4.5 * AutoMovieArchetypeUnits.INCH,
      "grip sizes 4 to 4 1/2 in round, Babolat Pure Drive Lite (https://tennisracquets.com/products/babolat-pure-drive-lite-tennis-racquet)",
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.293, 0.307, RACKET_BABOLAT_SOURCE),
  },
  badminton: {
    length: AutoMovieArchetypeBand.metres(
      0.673,
      0.677,
      "Yonex Astrox 10DG, 675 mm +/- 2 (https://www.badmintonbay.com/yonex-astrox-10dg-navy-turquoise-4ug5-badminton-racket.html), inside the BWF Law 4.1's 680 mm",
    ),
    gripCircumference: AutoMovieArchetypeBand.metres(
      0.08,
      0.084,
      "a Yonex G5 grip, 80 to 84 mm round (https://www.badmintonbay.com/yonex-astrox-10dg-navy-turquoise-4ug5-badminton-racket.html)",
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.08,
      0.0899,
      "Yonex weight grades 4U, 80 to 84.9 g, and 3U, 85 to 89.9 g (https://centralsports.co.uk/products/yonex-astrox-100-tour-kurenai)",
    ),
  },
  squash: {},
  tableTennis: {
    length: AutoMovieArchetypeBand.metres(
      0.257,
      0.257,
      `${RACKET_BUTTERFLY_SOURCE}: the blade's 157 mm and the handle's 100 mm`,
    ),
    headWidth: AutoMovieArchetypeBand.metres(
      0.15,
      0.15,
      RACKET_BUTTERFLY_SOURCE,
    ),
    headLength: AutoMovieArchetypeBand.metres(
      0.157,
      0.157,
      RACKET_BUTTERFLY_SOURCE,
    ),
    handleLength: AutoMovieArchetypeBand.metres(
      0.1,
      0.1,
      RACKET_BUTTERFLY_SOURCE,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.022,
      0.024,
      RACKET_BUTTERFLY_SOURCE,
    ),
  },
  padel: {
    mass: AutoMovieArchetypeBand.of("kg", 0.36, 0.36, RACKET_HEAD_SOURCE),
  },
};
