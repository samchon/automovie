import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { noted } from "../authored-measures/noted";
import { BALL_BUILD_USBC_SOURCE } from "./BALL_BUILD_USBC_SOURCE";

/**
 * World Squash singles rules, double yellow dot ball.
 */
const BALL_BUILD_WSF_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Squash Singles Rules, Appendix 7",
  address: "https://worldsquashofficiating.com/rules-of-squash/",
};

/**
 * WPA equipment specifications for standard pool balls.
 */
const BALL_BUILD_WPA_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "WPA Recommended Equipment Specifications, Balls",
  address: "https://www.wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf",
};

/**
 * WBSC Fast Pitch Rules, completed 12-inch ball.
 */
const BALL_BUILD_WBSC_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "WBSC Official Rules of Softball, Fast Pitch 2026–2029, Appendix 3 B.1",
  address: "https://static.wbsc.org/uploads/federations/0/cms/documents/c4423d39-179f-04ec-9054-99f919b1f85b.pdf",
};

/**
 * World Lacrosse Sixes 2026–28, ball specifications.
 */
const BALL_BUILD_SIXES_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Lacrosse Sixes Rules 2026–28, §2.1.1",
  address: "https://worldlacrosse.sport/wp-content/uploads/2026/05/26-28-Sixes-Rule-Book_v2_0526.pdf",
};

/**
 * World Rugby, Law 2.
 */
const BALL_BUILD_RUGBY_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "World Rugby Law 2, 2015 edition",
      address: "https://passport.world.rugby/media/i0ejgzmf/ball_pressure_en.pdf",
      reads: "length in line 280 to 300 mm, circumference in width 580 to 620 mm",
    },
    {
      type: "web",
      title: "World Rugby Law 2.3",
      address: "https://passport.world.rugby/laws-of-the-game/laws-by-number/2-ball/",
      reads: "410 to 460 g",
    },
  ],
};

/**
 * IIHF Rule Book 2026/27, Rule 13.1, the puck.
 */
const BALL_BUILD_PUCK_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "IIHF Official Rule Book 2026/27, Rule 13.1",
  address: "https://test.rulebook.iihf.com/documents/rule-book-2026-27/13",
  reads: "2.5 cm thick, 7.6 cm in diameter, 156 to 170 g",
};

/**
 * Official Baseball Rules 2024, rule 3.01.
 */
const BALL_BUILD_OBR_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Official Baseball Rules 2024, rule 3.01",
  address: "https://www.baseball.ca/uploads/files/2024%20Rules/2024%20MLB%20Official%20Rules%20-%20EN.pdf",
};

/**
 * NFL Official Playing Rules 2026, Rule 2, Section 1.
 */
const BALL_BUILD_NFL_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "NFL Official Playing Rules 2026, Rule 2, Section 1",
  address: "https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf",
  reads: "long axis 11 to 11 1/4 in, short circumference 21 to 21 1/4 in, 14 to 15 oz",
};

/**
 * MCC Laws of Cricket, Law 4, the men's ball.
 */
const BALL_BUILD_MCC_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "MCC Laws of Cricket, 2017 Code 3rd Edition 2022, Law 4, weight and size",
  address: "https://www.lords.org/getmedia/81bd1d01-c7e7-42f6-ac70-80473a050c32/Laws-of-Cricket-2017-Code-3rd-Edition-2022_1.docx",
};

/**
 * ITTF 2026 Statutes, Law 2.3.
 */
const BALL_BUILD_ITTF_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "ITTF Statutes 2026, 2.3",
  address: "https://documents.ittf.sport/sites/default/files/public/2026-02/2026_Statutes_v1_consolidated_clean.pdf",
};

/**
 * ITTF acceptance mass interval for one ball, distinct from batch means.
 */
const BALL_BUILD_ITTF_MASS_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "ITTF Technical Leaflet T3, §B.1, individual ball mass",
  address: "https://nttc.nl/wp-content/uploads/2015/05/ITTF_T3.pdf",
};

/**
 * ITF, Rules of Tennis 2026, Appendix I, Types 1 and 2.
 */
const BALL_BUILD_ITF_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "ITF Rules of Tennis 2026, Appendix I, Types 1 and 2",
  address: "https://www.world.tennis/media/7221/2026-rules-of-tennis-english.pdf",
};

/**
 * IHF, Ball Regulations, Article 2.1, size 3 with resin.
 */
const BALL_BUILD_IHF_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "IHF Technical Regulations, Ball Regulations, 9 December 2020, Article 2.1, size 3 with resin",
  address: "https://www.ihf.info/sites/default/files/2025-02/13A%20-%20Ball%20Regulations_E.pdf",
};

/**
 * IFAB, Laws of the Game, Law 2, the ball.
 */
const BALL_BUILD_IFAB_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "IFAB Laws of the Game, Law 2",
  address: "https://www.theifab.com/laws/latest/the-ball/",
};

/**
 * FIFA Futsal, size and mass range.
 */
const BALL_BUILD_FUTSAL_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIFA Futsal Laws of the Game 2025–26, Law 2",
  address: "https://www.stxref.org/wp-content/uploads/2025-26-FIFA-Futsal-LOTG.pdf",
};

/**
 * FIVB, Official Volleyball Rules 2025-2028, rule 3.1.
 */
const BALL_BUILD_FIVB_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIVB Official Volleyball Rules 2025-2028, French edition, 3.1",
  address: "https://www.fivb.com/wp-content/uploads/2025/06/FIVB-Volleyball_Rules2025_2028-FR-v04.pdf",
};

/**
 * FIP padel rules, ball specifications.
 */
const BALL_BUILD_FIP_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIP Rules of Padel, The Ball",
  address: "https://www.padelfip.com/documents/",
};

/**
 * FIH Rules of Hockey 2026, equipment specification 3.1.
 */
const BALL_BUILD_FIH_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIH Rules of Hockey 2026, equipment §3.1",
  address: "https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf",
};

/**
 * FIBA, Official Basketball Rules 2026, Basketball Equipment, Table 1.
 */
const BALL_BUILD_FIBA_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIBA Official Basketball Rules 2026, Basketball Equipment, 2.4 and Table 1, size 7",
  address: "https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf",
};

/**
 * The published ranges of each kind's sizes, by sport and shape.
 */
export const BALL_BUILD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBall.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeBall.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>
      >
    >
  >
> = {
  football: {
    circumference: AutoMovieArchetypeBand.metres(
      0.68,
      0.7,
      noted(BALL_BUILD_IFAB_SOURCE, "circumference 68 to 70 cm"),
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.41,
      0.45,
      noted(BALL_BUILD_IFAB_SOURCE, "410 to 450 g at the start of the match"),
    ),
  },
  basketball: {
    circumference: AutoMovieArchetypeBand.metres(
      0.75,
      0.77,
      noted(BALL_BUILD_FIBA_SOURCE, "circumference 750 to 770 mm"),
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.58,
      0.62,
      noted(BALL_BUILD_FIBA_SOURCE, "580 to 620 g"),
    ),
  },
  volleyball: {
    circumference: AutoMovieArchetypeBand.metres(
      0.65,
      0.67,
      noted(BALL_BUILD_FIVB_SOURCE, "circumference 65 to 67 cm"),
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.26,
      0.28,
      noted(BALL_BUILD_FIVB_SOURCE, "260 to 280 g"),
    ),
  },
  handball: {
    circumference: AutoMovieArchetypeBand.metres(
      0.58,
      0.6,
      noted(BALL_BUILD_IHF_SOURCE, "circumference 58 to 60 cm"),
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.425,
      0.475,
      noted(BALL_BUILD_IHF_SOURCE, "425 to 475 g"),
    ),
  },
  tennis: {
    diameter: AutoMovieArchetypeBand.metres(
      0.0654,
      0.0686,
      noted(BALL_BUILD_ITF_SOURCE, "size 6.54 to 6.86 cm"),
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.056,
      0.0594,
      noted(BALL_BUILD_ITF_SOURCE, "56.0 to 59.4 g"),
    ),
  },
  baseball: {
    circumference: AutoMovieArchetypeBand.metres(
      9 * AutoMovieArchetypeUnits.INCH,
      9.25 * AutoMovieArchetypeUnits.INCH,
      noted(BALL_BUILD_OBR_SOURCE, "not less than nine nor more than 9 1/4 in round"),
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      5 * AutoMovieArchetypeUnits.OUNCE,
      5.25 * AutoMovieArchetypeUnits.OUNCE,
      noted(BALL_BUILD_OBR_SOURCE, "not less than five nor more than 5 1/4 oz"),
    ),
  },
  softball: {
    circumference: AutoMovieArchetypeBand.metres(0.302, 0.308, BALL_BUILD_WBSC_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.178, 0.1984, BALL_BUILD_WBSC_SOURCE),
  },
  // A one-sided rule is no range to draw from; see `BALL_BUILD_RULES`.
  golf: {},
  cricket: {
    circumference: AutoMovieArchetypeBand.metres(
      0.224,
      0.229,
      noted(BALL_BUILD_MCC_SOURCE, "22.4 to 22.9 cm round"),
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.1559,
      0.163,
      noted(BALL_BUILD_MCC_SOURCE, "155.9 to 163 g"),
    ),
  },
  bowling: {
    diameter: AutoMovieArchetypeBand.metres(
      8.5 * AutoMovieArchetypeUnits.INCH,
      8.595 * AutoMovieArchetypeUnits.INCH,
      noted(BALL_BUILD_USBC_SOURCE, "8.500 to 8.595 in in diameter"),
    ),
  },
  rugby: {
    circumference: AutoMovieArchetypeBand.metres(0.58, 0.62, BALL_BUILD_RUGBY_SOURCE),
    length: AutoMovieArchetypeBand.metres(0.28, 0.3, BALL_BUILD_RUGBY_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.41, 0.46, BALL_BUILD_RUGBY_SOURCE),
  },
  americanFootball: {
    circumference: AutoMovieArchetypeBand.metres(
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
    circumference: AutoMovieArchetypeBand.metres(0.62, 0.64, BALL_BUILD_FUTSAL_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.4, 0.44, BALL_BUILD_FUTSAL_SOURCE),
  },
  tableTennis: {
    diameter: AutoMovieArchetypeBand.value("m", 0.04, BALL_BUILD_ITTF_SOURCE),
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
    circumference: AutoMovieArchetypeBand.metres(0.224, 0.235, BALL_BUILD_FIH_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.156, 0.163, BALL_BUILD_FIH_SOURCE),
  },
  lacrosse: {
    circumference: AutoMovieArchetypeBand.metres(0.197, 0.203, BALL_BUILD_SIXES_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.14175,
      0.14883,
      BALL_BUILD_SIXES_SOURCE,
    ),
  },
  puck: {
    diameter: AutoMovieArchetypeBand.value(
      "m",
      0.076,
      BALL_BUILD_PUCK_SOURCE,
    ),
    length: AutoMovieArchetypeBand.value("m", 0.025, BALL_BUILD_PUCK_SOURCE),
    mass: AutoMovieArchetypeBand.of("kg", 0.156, 0.17, BALL_BUILD_PUCK_SOURCE),
  },
};
