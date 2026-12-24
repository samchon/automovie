import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { CAR_BANDS_DATA_SHARED } from "./CAR_BANDS_DATA_SHARED";

/** A panel van and a crew-cab pickup, read at their maker's technical specifications. */
const TRANSIT: string =
  "Ford Transit Custom 2023 technical specification, L1H1 van (https://www.fordpers.be/content/documents/news/2023/2023_10_09_transit_custom_2023_technical_specification_eu.pdf)";
const RANGER: string =
  "2025 Ford Ranger technical specifications, SuperCrew 4x2 and 4x4 (https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025_Ford_Ranger_Technical_Specifications.pdf)";

/** The bands of the classes that are passenger cars. */
const PASSENGER: Readonly<Record<"seatHeight", IAutoMovieModelBand>> = {
  seatHeight: AutoMovieArchetypeBand.metres(
    0.127,
    0.405,
    "SAE J1100 (2001) (https://archive.org/stream/gov.law.sae.j1100.2001/sae.j1100.2001_djvu.txt): class A seat height H30, 127 to 405 mm",
  ),
};

/**
 * The band of each free dimension of a car, by class, with the source it was
 * read at; `AutoMovieArchetypeCar.BANDS` is this table. A class lacks the
 * dimensions of the parts it does not have: only the sedan and the hatchback
 * have a boot, only the van a sliding door and a cargo floor, only the pickup a
 * bed. A model's own figures are its read model's (`CAR_MODELS`), not bands;
 * each row owns its equipment measurements. */
export const CAR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeCar.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeCar.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  hatchback: {
    ...CAR_BANDS_DATA_SHARED,
    ...PASSENGER,
  },
  sedan: {
    ...CAR_BANDS_DATA_SHARED,
    ...PASSENGER,
  },
  van: {
    ...CAR_BANDS_DATA_SHARED,
    steeringRatio: AutoMovieArchetypeBand.of(
      "",
      15.7,
      15.7,
      `${TRANSIT}: ratio 15.7:1`,
    ),
    sideDoorWidth: AutoMovieArchetypeBand.metres(
      1.03,
      1.03,
      `${TRANSIT}: side door aperture width`,
    ),
  },
  pickup: {
    ...CAR_BANDS_DATA_SHARED,
    length: AutoMovieArchetypeBand.metres(
      210.6 * AutoMovieArchetypeUnits.INCH,
      210.6 * AutoMovieArchetypeUnits.INCH,
      RANGER,
    ),
    width: AutoMovieArchetypeBand.metres(
      75.5 * AutoMovieArchetypeUnits.INCH,
      75.5 * AutoMovieArchetypeUnits.INCH,
      `${RANGER}: width excluding mirrors`,
    ),
    wheelbase: AutoMovieArchetypeBand.metres(
      128.7 * AutoMovieArchetypeUnits.INCH,
      128.7 * AutoMovieArchetypeUnits.INCH,
      RANGER,
    ),
    bedLength: AutoMovieArchetypeBand.metres(
      59.6 * AutoMovieArchetypeUnits.INCH,
      59.6 * AutoMovieArchetypeUnits.INCH,
      `${RANGER}: cargo bed length at floor`,
    ),
    bedWidth: AutoMovieArchetypeBand.metres(
      62.4 * AutoMovieArchetypeUnits.INCH,
      62.4 * AutoMovieArchetypeUnits.INCH,
      `${RANGER}: maximum width inside the box`,
    ),
  },
};
