import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { noted } from "../authored-measures/noted";
import { CAR_BANDS_DATA_SHARED } from "./CAR_BANDS_DATA_SHARED";

/** A panel van and a crew-cab pickup, read at their maker's technical specifications. */
const TRANSIT: IAutoMovieModelSource = {
  type: "web",
  title: "Ford Transit Custom 2023 technical specification, L1H1 van",
  address: "https://www.fordpers.be/content/documents/news/2023/2023_10_09_transit_custom_2023_technical_specification_eu.pdf",
};
const RANGER: IAutoMovieModelSource = {
  type: "web",
  title: "2025 Ford Ranger technical specifications, SuperCrew 4x2 and 4x4",
  address: "https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025_Ford_Ranger_Technical_Specifications.pdf",
};

/** The bands of the classes that are passenger cars. */
const PASSENGER: Readonly<Record<"seatHeight", IAutoMovieModelBand | IAutoMovieModelValue>> = {
  seatHeight: AutoMovieArchetypeBand.metres(
    0.127,
    0.405,
    {
      type: "web",
      title: "SAE J1100 (2001)",
      address: "https://archive.org/stream/gov.law.sae.j1100.2001/sae.j1100.2001_djvu.txt",
      reads: "class A seat height H30, 127 to 405 mm",
    },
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
      Partial<Record<AutoMovieArchetypeCar.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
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
    steeringRatio: AutoMovieArchetypeBand.value(
      "",
      15.7,
      noted(TRANSIT, "ratio 15.7:1"),
    ),
    sideDoorWidth: AutoMovieArchetypeBand.value(
      "m",
      1.03,
      noted(TRANSIT, "side door aperture width"),
    ),
  },
  pickup: {
    ...CAR_BANDS_DATA_SHARED,
    length: AutoMovieArchetypeBand.value(
      "m",
      210.6 * AutoMovieArchetypeUnits.INCH,
      RANGER,
    ),
    width: AutoMovieArchetypeBand.value(
      "m",
      75.5 * AutoMovieArchetypeUnits.INCH,
      noted(RANGER, "width excluding mirrors"),
    ),
    wheelbase: AutoMovieArchetypeBand.value(
      "m",
      128.7 * AutoMovieArchetypeUnits.INCH,
      RANGER,
    ),
    bedLength: AutoMovieArchetypeBand.value(
      "m",
      59.6 * AutoMovieArchetypeUnits.INCH,
      noted(RANGER, "cargo bed length at floor"),
    ),
    bedWidth: AutoMovieArchetypeBand.value(
      "m",
      62.4 * AutoMovieArchetypeUnits.INCH,
      noted(RANGER, "maximum width inside the box"),
    ),
  },
};
