import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBall } from "../../sport/equipment/AutoMovieArchetypeBall";
import { BALL_BUILD_FIBA_SOURCE } from "./BALL_BUILD_FIBA_SOURCE";
import { BALL_BUILD_FIH_SOURCE } from "./BALL_BUILD_FIH_SOURCE";
import { BALL_BUILD_FIP_SOURCE } from "./BALL_BUILD_FIP_SOURCE";
import { BALL_BUILD_FIVB_SOURCE } from "./BALL_BUILD_FIVB_SOURCE";
import { BALL_BUILD_FUTSAL_SOURCE } from "./BALL_BUILD_FUTSAL_SOURCE";
import { BALL_BUILD_IFAB_SOURCE } from "./BALL_BUILD_IFAB_SOURCE";
import { BALL_BUILD_IHF_SOURCE } from "./BALL_BUILD_IHF_SOURCE";
import { BALL_BUILD_ITF_SOURCE } from "./BALL_BUILD_ITF_SOURCE";
import { BALL_BUILD_ITTF_MASS_SOURCE } from "./BALL_BUILD_ITTF_MASS_SOURCE";
import { BALL_BUILD_ITTF_SOURCE } from "./BALL_BUILD_ITTF_SOURCE";
import { BALL_BUILD_MCC_SOURCE } from "./BALL_BUILD_MCC_SOURCE";
import { BALL_BUILD_NFL_SOURCE } from "./BALL_BUILD_NFL_SOURCE";
import { BALL_BUILD_OBR_SOURCE } from "./BALL_BUILD_OBR_SOURCE";
import { BALL_BUILD_PUCK_SOURCE } from "./BALL_BUILD_PUCK_SOURCE";
import { BALL_BUILD_RANDA_SOURCE } from "./BALL_BUILD_RANDA_SOURCE";
import { BALL_BUILD_RUGBY_SOURCE } from "./BALL_BUILD_RUGBY_SOURCE";
import { BALL_BUILD_SIXES_SOURCE } from "./BALL_BUILD_SIXES_SOURCE";
import { BALL_BUILD_USBC_SOURCE } from "./BALL_BUILD_USBC_SOURCE";
import { BALL_BUILD_WBSC_SOURCE } from "./BALL_BUILD_WBSC_SOURCE";
import { BALL_BUILD_WPA_SOURCE } from "./BALL_BUILD_WPA_SOURCE";
import { BALL_BUILD_WSF_SOURCE } from "./BALL_BUILD_WSF_SOURCE";
import { ballDiameterBand } from "./ballDiameterBand";

/**
 * The published bands by sport and shape.
 */
export const BALL_BUILD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBall.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeBall.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  football: {
    diameter: ballDiameterBand(
      0.68,
      0.7,
      `${BALL_BUILD_IFAB_SOURCE}: circumference 68 to 70 cm`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.41,
      0.45,
      `${BALL_BUILD_IFAB_SOURCE}: 410 to 450 g at the start of the match`,
    ),
  },
  basketball: {
    diameter: ballDiameterBand(
      0.75,
      0.77,
      `${BALL_BUILD_FIBA_SOURCE}: circumference 750 to 770 mm`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.58,
      0.62,
      `${BALL_BUILD_FIBA_SOURCE}: 580 to 620 g`,
    ),
  },
  volleyball: {
    diameter: ballDiameterBand(
      0.65,
      0.67,
      `${BALL_BUILD_FIVB_SOURCE}: circumference 65 to 67 cm`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.26,
      0.28,
      `${BALL_BUILD_FIVB_SOURCE}: 260 to 280 g`,
    ),
  },
  handball: {
    diameter: ballDiameterBand(
      0.58,
      0.6,
      `${BALL_BUILD_IHF_SOURCE}: circumference 58 to 60 cm`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.425,
      0.475,
      `${BALL_BUILD_IHF_SOURCE}: 425 to 475 g`,
    ),
  },
  tennis: {
    diameter: AutoMovieArchetypeBand.metres(
      0.0654,
      0.0686,
      `${BALL_BUILD_ITF_SOURCE}: size 6.54 to 6.86 cm`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.056,
      0.0594,
      `${BALL_BUILD_ITF_SOURCE}: 56.0 to 59.4 g`,
    ),
  },
  baseball: {
    diameter: ballDiameterBand(
      9 * AutoMovieArchetypeUnits.INCH,
      9.25 * AutoMovieArchetypeUnits.INCH,
      `${BALL_BUILD_OBR_SOURCE}: not less than nine nor more than 9 1/4 in round`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      5 * AutoMovieArchetypeUnits.OUNCE,
      5.25 * AutoMovieArchetypeUnits.OUNCE,
      `${BALL_BUILD_OBR_SOURCE}: not less than five nor more than 5 1/4 oz`,
    ),
  },
  softball: {
    diameter: ballDiameterBand(0.302, 0.308, BALL_BUILD_WBSC_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.178, 0.1984, BALL_BUILD_WBSC_SOURCE),
  },
  golf: {
    diameter: AutoMovieArchetypeBand.metres(
      0.04267,
      0.04267,
      `${BALL_BUILD_RANDA_SOURCE}: not less than 1.680 in (42.67 mm) across, the limit the model takes`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.045,
      0.04593,
      `${BALL_BUILD_RANDA_SOURCE}: not greater than 1.620 oz (45.93 g); the rule sets no least weight and no maker's ball weight was read, so the lower end is provisional`,
      true,
    ),
  },
  cricket: {
    diameter: ballDiameterBand(
      0.224,
      0.229,
      `${BALL_BUILD_MCC_SOURCE}: 22.4 to 22.9 cm round`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.1559,
      0.163,
      `${BALL_BUILD_MCC_SOURCE}: 155.9 to 163 g`,
    ),
  },
  bowling: {
    diameter: AutoMovieArchetypeBand.metres(
      8.5 * AutoMovieArchetypeUnits.INCH,
      8.595 * AutoMovieArchetypeUnits.INCH,
      `${BALL_BUILD_USBC_SOURCE}: 8.500 to 8.595 in in diameter`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      16 * AutoMovieArchetypeUnits.POUND,
      16 * AutoMovieArchetypeUnits.POUND,
      `${BALL_BUILD_USBC_SOURCE}: not exceeding 16.00 lb, with no minimum, the limit the model takes`,
    ),
  },
  rugby: {
    diameter: ballDiameterBand(0.58, 0.62, BALL_BUILD_RUGBY_SOURCE),
    length: AutoMovieArchetypeBand.metres(0.28, 0.3, BALL_BUILD_RUGBY_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.41, 0.46, BALL_BUILD_RUGBY_SOURCE),
  },
  americanFootball: {
    diameter: ballDiameterBand(
      21 * AutoMovieArchetypeUnits.INCH,
      21.25 * AutoMovieArchetypeUnits.INCH,
      BALL_BUILD_NFL_SOURCE,
    ),
    length: AutoMovieArchetypeBand.metres(
      11 * AutoMovieArchetypeUnits.INCH,
      11.25 * AutoMovieArchetypeUnits.INCH,
      BALL_BUILD_NFL_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      14 * AutoMovieArchetypeUnits.OUNCE,
      15 * AutoMovieArchetypeUnits.OUNCE,
      BALL_BUILD_NFL_SOURCE,
    ),
  },
  futsal: {
    diameter: ballDiameterBand(0.62, 0.64, BALL_BUILD_FUTSAL_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.4, 0.44, BALL_BUILD_FUTSAL_SOURCE),
  },
  tableTennis: {
    diameter: AutoMovieArchetypeBand.metres(0.04, 0.04, BALL_BUILD_ITTF_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.00267,
      0.00277,
      BALL_BUILD_ITTF_MASS_SOURCE,
    ),
  },
  padel: {
    diameter: AutoMovieArchetypeBand.metres(
      0.0635,
      0.0677,
      BALL_BUILD_FIP_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.056, 0.0594, BALL_BUILD_FIP_SOURCE),
  },
  squash: {
    diameter: AutoMovieArchetypeBand.metres(
      0.0395,
      0.0405,
      BALL_BUILD_WSF_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.023, 0.025, BALL_BUILD_WSF_SOURCE),
  },
  pool: {
    diameter: AutoMovieArchetypeBand.metres(
      2.25 * AutoMovieArchetypeUnits.INCH,
      2.255 * AutoMovieArchetypeUnits.INCH,
      BALL_BUILD_WPA_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      5.5 * AutoMovieArchetypeUnits.OUNCE,
      6 * AutoMovieArchetypeUnits.OUNCE,
      BALL_BUILD_WPA_SOURCE,
    ),
  },
  fieldHockey: {
    diameter: ballDiameterBand(0.224, 0.235, BALL_BUILD_FIH_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.156, 0.163, BALL_BUILD_FIH_SOURCE),
  },
  lacrosse: {
    diameter: ballDiameterBand(0.197, 0.203, BALL_BUILD_SIXES_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.14175,
      0.14883,
      BALL_BUILD_SIXES_SOURCE,
    ),
  },
  puck: {
    diameter: AutoMovieArchetypeBand.metres(
      0.076,
      0.076,
      BALL_BUILD_PUCK_SOURCE,
    ),
    length: AutoMovieArchetypeBand.metres(0.025, 0.025, BALL_BUILD_PUCK_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.156, 0.17, BALL_BUILD_PUCK_SOURCE),
  },
};
