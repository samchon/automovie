import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBall } from "../../sport/AutoMovieArchetypeBall";
import { BALL_BUILD_DATA_FIBA } from "./BALL_BUILD_DATA_FIBA";
import { BALL_BUILD_DATA_FIH } from "./BALL_BUILD_DATA_FIH";
import { BALL_BUILD_DATA_FIP } from "./BALL_BUILD_DATA_FIP";
import { BALL_BUILD_DATA_FIVB } from "./BALL_BUILD_DATA_FIVB";
import { BALL_BUILD_DATA_FUTSAL } from "./BALL_BUILD_DATA_FUTSAL";
import { BALL_BUILD_DATA_IFAB } from "./BALL_BUILD_DATA_IFAB";
import { BALL_BUILD_DATA_IHF } from "./BALL_BUILD_DATA_IHF";
import { BALL_BUILD_DATA_ITF } from "./BALL_BUILD_DATA_ITF";
import { BALL_BUILD_DATA_ITTF } from "./BALL_BUILD_DATA_ITTF";
import { BALL_BUILD_DATA_ITTF_MASS } from "./BALL_BUILD_DATA_ITTF_MASS";
import { BALL_BUILD_DATA_MCC } from "./BALL_BUILD_DATA_MCC";
import { BALL_BUILD_DATA_NFL } from "./BALL_BUILD_DATA_NFL";
import { BALL_BUILD_DATA_OBR } from "./BALL_BUILD_DATA_OBR";
import { BALL_BUILD_DATA_PUCK } from "./BALL_BUILD_DATA_PUCK";
import { BALL_BUILD_DATA_RANDA } from "./BALL_BUILD_DATA_RANDA";
import { BALL_BUILD_DATA_RUGBY } from "./BALL_BUILD_DATA_RUGBY";
import { BALL_BUILD_DATA_SIXES } from "./BALL_BUILD_DATA_SIXES";
import { BALL_BUILD_DATA_USBC } from "./BALL_BUILD_DATA_USBC";
import { BALL_BUILD_DATA_WBSC } from "./BALL_BUILD_DATA_WBSC";
import { BALL_BUILD_DATA_WPA } from "./BALL_BUILD_DATA_WPA";
import { BALL_BUILD_DATA_WSF } from "./BALL_BUILD_DATA_WSF";
import { kgBallBuildData } from "./kgBallBuildData";
import { roundBallBuildData } from "./roundBallBuildData";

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
    diameter: roundBallBuildData(
      0.68,
      0.7,
      `${BALL_BUILD_DATA_IFAB}: circumference 68 to 70 cm`,
    ),
    mass: kgBallBuildData(
      0.41,
      0.45,
      `${BALL_BUILD_DATA_IFAB}: 410 to 450 g at the start of the match`,
    ),
  },
  basketball: {
    diameter: roundBallBuildData(
      0.75,
      0.77,
      `${BALL_BUILD_DATA_FIBA}: circumference 750 to 770 mm`,
    ),
    mass: kgBallBuildData(0.58, 0.62, `${BALL_BUILD_DATA_FIBA}: 580 to 620 g`),
  },
  volleyball: {
    diameter: roundBallBuildData(
      0.65,
      0.67,
      `${BALL_BUILD_DATA_FIVB}: circumference 65 to 67 cm`,
    ),
    mass: kgBallBuildData(0.26, 0.28, `${BALL_BUILD_DATA_FIVB}: 260 to 280 g`),
  },
  handball: {
    diameter: roundBallBuildData(
      0.58,
      0.6,
      `${BALL_BUILD_DATA_IHF}: circumference 58 to 60 cm`,
    ),
    mass: kgBallBuildData(0.425, 0.475, `${BALL_BUILD_DATA_IHF}: 425 to 475 g`),
  },
  tennis: {
    diameter: AutoMovieArchetypeBand.metres(
      0.0654,
      0.0686,
      `${BALL_BUILD_DATA_ITF}: size 6.54 to 6.86 cm`,
    ),
    mass: kgBallBuildData(
      0.056,
      0.0594,
      `${BALL_BUILD_DATA_ITF}: 56.0 to 59.4 g`,
    ),
  },
  baseball: {
    diameter: roundBallBuildData(
      9 * AutoMovieArchetypeUnits.INCH,
      9.25 * AutoMovieArchetypeUnits.INCH,
      `${BALL_BUILD_DATA_OBR}: not less than nine nor more than 9 1/4 in round`,
    ),
    mass: kgBallBuildData(
      5 * AutoMovieArchetypeUnits.OUNCE,
      5.25 * AutoMovieArchetypeUnits.OUNCE,
      `${BALL_BUILD_DATA_OBR}: not less than five nor more than 5 1/4 oz`,
    ),
  },
  softball: {
    diameter: roundBallBuildData(0.302, 0.308, BALL_BUILD_DATA_WBSC),
    mass: kgBallBuildData(0.178, 0.1984, BALL_BUILD_DATA_WBSC),
  },
  golf: {
    diameter: AutoMovieArchetypeBand.metres(
      0.04267,
      0.04267,
      `${BALL_BUILD_DATA_RANDA}: not less than 1.680 in (42.67 mm) across, the limit the model takes`,
    ),
    mass: kgBallBuildData(
      0.045,
      0.04593,
      `${BALL_BUILD_DATA_RANDA}: not greater than 1.620 oz (45.93 g); the rule sets no least weight and no maker's ball weight was read, so the lower end is provisional`,
      true,
    ),
  },
  cricket: {
    diameter: roundBallBuildData(
      0.224,
      0.229,
      `${BALL_BUILD_DATA_MCC}: 22.4 to 22.9 cm round`,
    ),
    mass: kgBallBuildData(
      0.1559,
      0.163,
      `${BALL_BUILD_DATA_MCC}: 155.9 to 163 g`,
    ),
  },
  bowling: {
    diameter: AutoMovieArchetypeBand.metres(
      8.5 * AutoMovieArchetypeUnits.INCH,
      8.595 * AutoMovieArchetypeUnits.INCH,
      `${BALL_BUILD_DATA_USBC}: 8.500 to 8.595 in in diameter`,
    ),
    mass: kgBallBuildData(
      16 * AutoMovieArchetypeUnits.POUND,
      16 * AutoMovieArchetypeUnits.POUND,
      `${BALL_BUILD_DATA_USBC}: not exceeding 16.00 lb, with no minimum, the limit the model takes`,
    ),
  },
  rugby: {
    diameter: roundBallBuildData(0.58, 0.62, BALL_BUILD_DATA_RUGBY),
    length: AutoMovieArchetypeBand.metres(0.28, 0.3, BALL_BUILD_DATA_RUGBY),
    mass: kgBallBuildData(0.41, 0.46, BALL_BUILD_DATA_RUGBY),
  },
  americanFootball: {
    diameter: roundBallBuildData(
      21 * AutoMovieArchetypeUnits.INCH,
      21.25 * AutoMovieArchetypeUnits.INCH,
      BALL_BUILD_DATA_NFL,
    ),
    length: AutoMovieArchetypeBand.metres(
      11 * AutoMovieArchetypeUnits.INCH,
      11.25 * AutoMovieArchetypeUnits.INCH,
      BALL_BUILD_DATA_NFL,
    ),
    mass: kgBallBuildData(
      14 * AutoMovieArchetypeUnits.OUNCE,
      15 * AutoMovieArchetypeUnits.OUNCE,
      BALL_BUILD_DATA_NFL,
    ),
  },
  futsal: {
    diameter: roundBallBuildData(0.62, 0.64, BALL_BUILD_DATA_FUTSAL),
    mass: kgBallBuildData(0.4, 0.44, BALL_BUILD_DATA_FUTSAL),
  },
  tableTennis: {
    diameter: AutoMovieArchetypeBand.metres(0.04, 0.04, BALL_BUILD_DATA_ITTF),
    mass: kgBallBuildData(0.00267, 0.00277, BALL_BUILD_DATA_ITTF_MASS),
  },
  padel: {
    diameter: AutoMovieArchetypeBand.metres(0.0635, 0.0677, BALL_BUILD_DATA_FIP),
    mass: kgBallBuildData(0.056, 0.0594, BALL_BUILD_DATA_FIP),
  },
  squash: {
    diameter: AutoMovieArchetypeBand.metres(0.0395, 0.0405, BALL_BUILD_DATA_WSF),
    mass: kgBallBuildData(0.023, 0.025, BALL_BUILD_DATA_WSF),
  },
  pool: {
    diameter: AutoMovieArchetypeBand.metres(
      2.25 * AutoMovieArchetypeUnits.INCH,
      2.255 * AutoMovieArchetypeUnits.INCH,
      BALL_BUILD_DATA_WPA,
    ),
    mass: kgBallBuildData(
      5.5 * AutoMovieArchetypeUnits.OUNCE,
      6 * AutoMovieArchetypeUnits.OUNCE,
      BALL_BUILD_DATA_WPA,
    ),
  },
  fieldHockey: {
    diameter: roundBallBuildData(0.224, 0.235, BALL_BUILD_DATA_FIH),
    mass: kgBallBuildData(0.156, 0.163, BALL_BUILD_DATA_FIH),
  },
  lacrosse: {
    diameter: roundBallBuildData(0.197, 0.203, BALL_BUILD_DATA_SIXES),
    mass: kgBallBuildData(0.14175, 0.14883, BALL_BUILD_DATA_SIXES),
  },
  puck: {
    diameter: AutoMovieArchetypeBand.metres(0.076, 0.076, BALL_BUILD_DATA_PUCK),
    length: AutoMovieArchetypeBand.metres(0.025, 0.025, BALL_BUILD_DATA_PUCK),
    mass: kgBallBuildData(0.156, 0.17, BALL_BUILD_DATA_PUCK),
  },
};
