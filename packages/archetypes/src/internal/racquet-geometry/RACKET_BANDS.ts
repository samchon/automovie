import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { RACKET_BABOLAT_SOURCE } from "./RACKET_BABOLAT_SOURCE";
import { RACKET_BUTTERFLY_SOURCE } from "./RACKET_BUTTERFLY_SOURCE";
import { RACKET_BWF_SOURCE } from "./RACKET_BWF_SOURCE";
import { RACKET_FIP_SOURCE } from "./RACKET_FIP_SOURCE";
import { RACKET_HEAD_SOURCE } from "./RACKET_HEAD_SOURCE";
import { RACKET_ITF_SOURCE } from "./RACKET_ITF_SOURCE";

/** The band of each free racket dimension, by kind. */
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
    headWidth: AutoMovieArchetypeBand.metres(
      0.247,
      0.292,
      `${RACKET_ITF_SOURCE}: the hitting surface at most 29.2 cm wide; the narrower end is the ${RACKET_BABOLAT_SOURCE} head read as an ellipse of the rule's proportions`,
    ),
    headLength: AutoMovieArchetypeBand.metres(
      0.333,
      0.394,
      `${RACKET_ITF_SOURCE}: the hitting surface at most 39.4 cm long; the shorter end is the ${RACKET_BABOLAT_SOURCE} head read as an ellipse of the rule's proportions`,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      (4 * AutoMovieArchetypeUnits.INCH) / Math.PI,
      (4.5 * AutoMovieArchetypeUnits.INCH) / Math.PI,
      "grip sizes 4 to 4 1/2 in round, Babolat Pure Drive Lite (https://tennisracquets.com/products/babolat-pure-drive-lite-tennis-racquet), as a diameter",
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.293, 0.307, RACKET_BABOLAT_SOURCE),
  },
  badminton: {
    length: AutoMovieArchetypeBand.metres(
      0.673,
      0.677,
      "Yonex Astrox 10DG, 675 mm +/- 2 (https://www.badmintonbay.com/yonex-astrox-10dg-navy-turquoise-4ug5-badminton-racket.html), inside the BWF Law 4.1's 680 mm",
    ),
    headWidth: AutoMovieArchetypeBand.metres(
      0.23,
      0.23,
      `${RACKET_BWF_SOURCE}: the frame at most 230 mm wide, the limit the model takes`,
    ),
    headLength: AutoMovieArchetypeBand.metres(
      0.28,
      0.28,
      `${RACKET_BWF_SOURCE}: the strung area at most 280 mm long, the limit the model takes`,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.08 / Math.PI,
      0.084 / Math.PI,
      "a Yonex G5 grip, 80 to 84 mm round (https://www.badmintonbay.com/yonex-astrox-10dg-navy-turquoise-4ug5-badminton-racket.html), as a diameter",
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.08,
      0.0899,
      "Yonex weight grades 4U, 80 to 84.9 g, and 3U, 85 to 89.9 g (https://centralsports.co.uk/products/yonex-astrox-100-tour-kurenai)",
    ),
  },
  squash: {
  },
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
    length: AutoMovieArchetypeBand.metres(
      0.455,
      0.455,
      `${RACKET_FIP_SOURCE}: maximum racket length 455 mm`,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.36, 0.36, RACKET_HEAD_SOURCE),
  },
};
