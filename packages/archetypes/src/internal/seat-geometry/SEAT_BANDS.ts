import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import { SEAT_BANDS_DATA_ARMS } from "./SEAT_BANDS_DATA_ARMS";
import { SEAT_BANDS_DATA_BACK } from "./SEAT_BANDS_DATA_BACK";
import { SEAT_BANDS_DATA_DEPTH } from "./SEAT_BANDS_DATA_DEPTH";
import { SEAT_BANDS_DATA_LOUNGE } from "./SEAT_BANDS_DATA_LOUNGE";
import { SEAT_BANDS_DATA_STOOL } from "./SEAT_BANDS_DATA_STOOL";
import { SEAT_BANDS_DATA_WIDTH } from "./SEAT_BANDS_DATA_WIDTH";
import { bandSeatBandsData } from "./bandSeatBandsData";
import { massSeatBandsData } from "./massSeatBandsData";

/**
 * The band of each free dimension of a seat, by kind, with the source it was
 * read at; `AutoMovieArchetypeSeat.BANDS` is this table.
 */
export const SEAT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeSeat.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeSeat.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  dining: {
    seatHeight: bandSeatBandsData(0.43, 0.457, SEAT_BANDS_DATA_LOUNGE),
    seatDepth: bandSeatBandsData(0.38, 0.48, SEAT_BANDS_DATA_DEPTH),
    seatWidth: bandSeatBandsData(
      0.409,
      17.7 * AutoMovieArchetypeUnits.INCH,
      SEAT_BANDS_DATA_WIDTH,
    ),
    backHeight: bandSeatBandsData(0.36, 0.455, SEAT_BANDS_DATA_BACK),
    mass: massSeatBandsData(4, 7),
  },
  office: {
    seatHeight: bandSeatBandsData(
      0.38,
      0.56,
      "ANSI/HFES 100-2007, seat height adjustable within 38 to 56 cm, as summarised by WELL v2 (https://standard.wellcertified.com/v8/node/24535); one setting of the adjustable seat",
    ),
    seatDepth: bandSeatBandsData(
      0.425,
      0.485,
      "EN 1335-1:2020 Table 2, fixed seat depth of type B, 425 to 485 mm (https://www.bureaustoel.nl/wp-content/uploads/2022/01/NEN-EN-1335-1-april-2020.pdf)",
    ),
    seatWidth: bandSeatBandsData(
      17.7 * AutoMovieArchetypeUnits.INCH,
      0.51,
      "ANSI/HFES 100-2007 p. 87, seat at least 17.7 in wide, as quoted by the UC task chair checklist (https://uhs.berkeley.edu/sites/default/files/uc_task_chair_requirements_1.pdf), up to EN 1335-1:2020 Table 2's 510 mm clear distance between armrests",
      true,
    ),
    backHeight: bandSeatBandsData(0.36, 0.455, SEAT_BANDS_DATA_BACK),
    armHeight: bandSeatBandsData(
      0.2,
      0.25,
      "EN 1335-1:2020 Table 2, fixed armrest height above the seat of type C, 200 to 250 mm (https://www.bureaustoel.nl/wp-content/uploads/2022/01/NEN-EN-1335-1-april-2020.pdf)",
    ),
    mass: massSeatBandsData(10, 20),
  },
  armchair: {
    seatHeight: bandSeatBandsData(0.38, 0.457, SEAT_BANDS_DATA_LOUNGE),
    seatDepth: bandSeatBandsData(0.38, 0.48, SEAT_BANDS_DATA_DEPTH),
    seatWidth: bandSeatBandsData(
      0.46,
      0.51,
      "EN 1335-1:2020 Table 2, clear distance between armrests 460 to 510 mm (https://www.bureaustoel.nl/wp-content/uploads/2022/01/NEN-EN-1335-1-april-2020.pdf), applied to an armchair",
      true,
    ),
    backHeight: bandSeatBandsData(0.36, 0.455, SEAT_BANDS_DATA_BACK),
    armHeight: bandSeatBandsData(0.225, 0.275, SEAT_BANDS_DATA_ARMS),
    mass: massSeatBandsData(15, 30),
  },
  stool: {
    seatHeight: bandSeatBandsData(0.43, 0.457, SEAT_BANDS_DATA_LOUNGE, true),
    seatWidth: bandSeatBandsData(0.3, 0.35, SEAT_BANDS_DATA_STOOL, true),
    mass: massSeatBandsData(2, 4),
  },
  barStool: {
    seatHeight: bandSeatBandsData(
      AutoMovieArchetypeTable.BANDS.bar.height.maximum -
        12 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeTable.BANDS.bar.height.maximum -
        10 * AutoMovieArchetypeUnits.INCH,
      "a seat 10 to 12 in below the 42 in (1067 mm) bar counter of NKBA Kitchen Planning Guideline 9 (https://kb.nkba.org/uploads/2022/05/Kitchen-Planning-Guidelines.pdf); the gap is trade convention, not read at a source",
      true,
    ),
    seatWidth: bandSeatBandsData(0.3, 0.35, SEAT_BANDS_DATA_STOOL, true),
    footrestDrop: bandSeatBandsData(
      0.43,
      0.457,
      "the chair seat height of Blackler et al. 2018 taken as the drop from seat to footrest, so the shank hangs as it does on a chair; no footrest standard was found",
      true,
    ),
    mass: massSeatBandsData(4, 8),
  },
  bench: {
    seatHeight: bandSeatBandsData(
      0.43,
      0.485,
      "2010 ADA Standards 903.5, bench seat 17 to 19 in (430 to 485 mm) above the floor (https://www.access-board.gov/ada/)",
    ),
    seatDepth: bandSeatBandsData(
      0.51,
      0.61,
      "2010 ADA Standards 903.3, bench seat 20 to 24 in (510 to 610 mm) deep (https://www.access-board.gov/ada/)",
    ),
    seatWidth: bandSeatBandsData(
      0.61,
      0.61,
      "NKBA Kitchen Planning Guideline 9, 24 in (610 mm) of width per seated diner (https://kb.nkba.org/uploads/2022/05/Kitchen-Planning-Guidelines.pdf), applied to a bench place",
    ),
    backHeight: bandSeatBandsData(
      0.455,
      0.455,
      "2010 ADA Standards 903.4, bench back support to 18 in (455 mm) above the seat (https://www.access-board.gov/ada/)",
    ),
    mass: massSeatBandsData(6, 12),
  },
  sofa: {
    seatHeight: bandSeatBandsData(0.38, 0.457, SEAT_BANDS_DATA_LOUNGE),
    seatDepth: bandSeatBandsData(
      0.5,
      0.6,
      "no standard found; the sitting depth left by an 850 mm deep settee (Approved Document M Appendix D, https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/540330/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf) after its back",
      true,
    ),
    seatWidth: bandSeatBandsData(
      0.55,
      0.55,
      "Approved Document M Appendix D, a 3 seat settee is 550 mm longer than a 2 seat one (1850 against 1300 mm) (https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/540330/BR_PDF_AD_M1_2015_with_2016_amendments_V3.pdf)",
    ),
    backHeight: bandSeatBandsData(0.36, 0.455, SEAT_BANDS_DATA_BACK, true),
    armHeight: bandSeatBandsData(0.225, 0.275, SEAT_BANDS_DATA_ARMS, true),
    mass: massSeatBandsData(15, 25),
  },
};
