import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeRacket } from "../../sport/equipment/AutoMovieArchetypeRacket";
import { MAKER_UNREAD_SOURCE } from "../sport-implements/MAKER_UNREAD_SOURCE";
import { RACKET_BABOLAT_SOURCE } from "./RACKET_BABOLAT_SOURCE";
import { RACKET_BUTTERFLY_SOURCE } from "./RACKET_BUTTERFLY_SOURCE";
import { RACKET_BWF_SOURCE } from "./RACKET_BWF_SOURCE";
import { RACKET_FIP_SOURCE } from "./RACKET_FIP_SOURCE";
import { RACKET_HEAD_SOURCE } from "./RACKET_HEAD_SOURCE";
import { RACKET_ITF_SOURCE } from "./RACKET_ITF_SOURCE";
import { RACKET_WSF_SOURCE } from "./RACKET_WSF_SOURCE";

/** The band of each free racket dimension, by kind. */
export const RACKET_BANDS: Readonly<
  Record<
    AutoMovieArchetypeRacket.Kind,
    Readonly<Record<AutoMovieArchetypeRacket.Dimension, IAutoMovieArchetypeBand>>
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
    handleLength: AutoMovieArchetypeBand.metres(
      0.17,
      0.2,
      MAKER_UNREAD_SOURCE,
      true,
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
    handleLength: AutoMovieArchetypeBand.metres(
      0.19,
      0.21,
      MAKER_UNREAD_SOURCE,
      true,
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
    length: AutoMovieArchetypeBand.metres(0.67, 0.686, RACKET_WSF_SOURCE, true),
    headWidth: AutoMovieArchetypeBand.metres(
      0.19,
      0.215,
      RACKET_WSF_SOURCE,
      true,
    ),
    headLength: AutoMovieArchetypeBand.metres(
      0.25,
      0.28,
      MAKER_UNREAD_SOURCE,
      true,
    ),
    handleLength: AutoMovieArchetypeBand.metres(
      0.18,
      0.2,
      MAKER_UNREAD_SOURCE,
      true,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.03,
      0.034,
      MAKER_UNREAD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.11, 0.255, RACKET_WSF_SOURCE, true),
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
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.15,
      0.2,
      `${RACKET_BUTTERFLY_SOURCE} for the blade alone; the two rubbers' mass ${MAKER_UNREAD_SOURCE}`,
      true,
    ),
  },
  padel: {
    length: AutoMovieArchetypeBand.metres(
      0.455,
      0.455,
      `${RACKET_FIP_SOURCE}: maximum racket length 455 mm`,
    ),
    headWidth: AutoMovieArchetypeBand.metres(
      0.205,
      0.23,
      `${RACKET_FIP_SOURCE}: provisional head width within the overall limit`,
      true,
    ),
    headLength: AutoMovieArchetypeBand.metres(
      0.255,
      0.28,
      "provisional head length for the round paddle profile",
      true,
    ),
    handleLength: AutoMovieArchetypeBand.metres(
      0.12,
      0.145,
      `${RACKET_FIP_SOURCE}: provisional handle length within the limit`,
      true,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.03,
      0.034,
      "provisional adult grip diameter",
      true,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.36, 0.36, RACKET_HEAD_SOURCE),
  },
};
