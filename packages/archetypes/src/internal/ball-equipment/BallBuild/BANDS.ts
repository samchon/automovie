import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBall } from "../../../sport/AutoMovieArchetypeBall";
import * as BallBuildData from "../BallBuildData";

/**
 * The published bands by sport and shape.
 */
export const BANDS: Readonly<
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
    diameter: BallBuildData.round(
      0.68,
      0.7,
      `${BallBuildData.IFAB}: circumference 68 to 70 cm`,
    ),
    mass: BallBuildData.kg(
      0.41,
      0.45,
      `${BallBuildData.IFAB}: 410 to 450 g at the start of the match`,
    ),
  },
  basketball: {
    diameter: BallBuildData.round(
      0.75,
      0.77,
      `${BallBuildData.FIBA}: circumference 750 to 770 mm`,
    ),
    mass: BallBuildData.kg(0.58, 0.62, `${BallBuildData.FIBA}: 580 to 620 g`),
  },
  volleyball: {
    diameter: BallBuildData.round(
      0.65,
      0.67,
      `${BallBuildData.FIVB}: circumference 65 to 67 cm`,
    ),
    mass: BallBuildData.kg(0.26, 0.28, `${BallBuildData.FIVB}: 260 to 280 g`),
  },
  handball: {
    diameter: BallBuildData.round(
      0.58,
      0.6,
      `${BallBuildData.IHF}: circumference 58 to 60 cm`,
    ),
    mass: BallBuildData.kg(0.425, 0.475, `${BallBuildData.IHF}: 425 to 475 g`),
  },
  tennis: {
    diameter: AutoMovieArchetypeBand.metres(
      0.0654,
      0.0686,
      `${BallBuildData.ITF}: size 6.54 to 6.86 cm`,
    ),
    mass: BallBuildData.kg(
      0.056,
      0.0594,
      `${BallBuildData.ITF}: 56.0 to 59.4 g`,
    ),
  },
  baseball: {
    diameter: BallBuildData.round(
      9 * AutoMovieArchetypeUnits.INCH,
      9.25 * AutoMovieArchetypeUnits.INCH,
      `${BallBuildData.OBR}: not less than nine nor more than 9 1/4 in round`,
    ),
    mass: BallBuildData.kg(
      5 * AutoMovieArchetypeUnits.OUNCE,
      5.25 * AutoMovieArchetypeUnits.OUNCE,
      `${BallBuildData.OBR}: not less than five nor more than 5 1/4 oz`,
    ),
  },
  softball: {
    diameter: BallBuildData.round(0.302, 0.308, BallBuildData.WBSC),
    mass: BallBuildData.kg(0.178, 0.1984, BallBuildData.WBSC),
  },
  golf: {
    diameter: AutoMovieArchetypeBand.metres(
      0.04267,
      0.04267,
      `${BallBuildData.RANDA}: not less than 1.680 in (42.67 mm) across, the limit the model takes`,
    ),
    mass: BallBuildData.kg(
      0.045,
      0.04593,
      `${BallBuildData.RANDA}: not greater than 1.620 oz (45.93 g); the rule sets no least weight and no maker's ball weight was read, so the lower end is provisional`,
      true,
    ),
  },
  cricket: {
    diameter: BallBuildData.round(
      0.224,
      0.229,
      `${BallBuildData.MCC}: 22.4 to 22.9 cm round`,
    ),
    mass: BallBuildData.kg(
      0.1559,
      0.163,
      `${BallBuildData.MCC}: 155.9 to 163 g`,
    ),
  },
  bowling: {
    diameter: AutoMovieArchetypeBand.metres(
      8.5 * AutoMovieArchetypeUnits.INCH,
      8.595 * AutoMovieArchetypeUnits.INCH,
      `${BallBuildData.USBC}: 8.500 to 8.595 in in diameter`,
    ),
    mass: BallBuildData.kg(
      16 * AutoMovieArchetypeUnits.POUND,
      16 * AutoMovieArchetypeUnits.POUND,
      `${BallBuildData.USBC}: not exceeding 16.00 lb, with no minimum, the limit the model takes`,
    ),
  },
  rugby: {
    diameter: BallBuildData.round(0.58, 0.62, BallBuildData.RUGBY),
    length: AutoMovieArchetypeBand.metres(0.28, 0.3, BallBuildData.RUGBY),
    mass: BallBuildData.kg(0.41, 0.46, BallBuildData.RUGBY),
  },
  americanFootball: {
    diameter: BallBuildData.round(
      21 * AutoMovieArchetypeUnits.INCH,
      21.25 * AutoMovieArchetypeUnits.INCH,
      BallBuildData.NFL,
    ),
    length: AutoMovieArchetypeBand.metres(
      11 * AutoMovieArchetypeUnits.INCH,
      11.25 * AutoMovieArchetypeUnits.INCH,
      BallBuildData.NFL,
    ),
    mass: BallBuildData.kg(
      14 * AutoMovieArchetypeUnits.OUNCE,
      15 * AutoMovieArchetypeUnits.OUNCE,
      BallBuildData.NFL,
    ),
  },
  futsal: {
    diameter: BallBuildData.round(0.62, 0.64, BallBuildData.FUTSAL),
    mass: BallBuildData.kg(0.4, 0.44, BallBuildData.FUTSAL),
  },
  tableTennis: {
    diameter: AutoMovieArchetypeBand.metres(0.04, 0.04, BallBuildData.ITTF),
    mass: BallBuildData.kg(0.00267, 0.00277, BallBuildData.ITTF_MASS),
  },
  padel: {
    diameter: AutoMovieArchetypeBand.metres(0.0635, 0.0677, BallBuildData.FIP),
    mass: BallBuildData.kg(0.056, 0.0594, BallBuildData.FIP),
  },
  squash: {
    diameter: AutoMovieArchetypeBand.metres(0.0395, 0.0405, BallBuildData.WSF),
    mass: BallBuildData.kg(0.023, 0.025, BallBuildData.WSF),
  },
  pool: {
    diameter: AutoMovieArchetypeBand.metres(
      2.25 * AutoMovieArchetypeUnits.INCH,
      2.255 * AutoMovieArchetypeUnits.INCH,
      BallBuildData.WPA,
    ),
    mass: BallBuildData.kg(
      5.5 * AutoMovieArchetypeUnits.OUNCE,
      6 * AutoMovieArchetypeUnits.OUNCE,
      BallBuildData.WPA,
    ),
  },
  fieldHockey: {
    diameter: BallBuildData.round(0.224, 0.235, BallBuildData.FIH),
    mass: BallBuildData.kg(0.156, 0.163, BallBuildData.FIH),
  },
  lacrosse: {
    diameter: BallBuildData.round(0.197, 0.203, BallBuildData.SIXES),
    mass: BallBuildData.kg(0.14175, 0.14883, BallBuildData.SIXES),
  },
  puck: {
    diameter: AutoMovieArchetypeBand.metres(0.076, 0.076, BallBuildData.PUCK),
    length: AutoMovieArchetypeBand.metres(0.025, 0.025, BallBuildData.PUCK),
    mass: BallBuildData.kg(0.156, 0.17, BallBuildData.PUCK),
  },
};
