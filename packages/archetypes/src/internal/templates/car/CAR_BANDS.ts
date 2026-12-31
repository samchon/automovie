import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { CAR_BANDS_SHARED } from "./CAR_BANDS_SHARED";
import type { CarDimension } from "./CarDimension";
import type { CarKind } from "./CarKind";
import { TRANSIT_SOURCE } from "./TRANSIT_SOURCE";
import { noted } from "./noted";

const RANGER_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "2025 Ford Ranger technical specifications, SuperCrew 4x2 and 4x4",
  address: "https://www.fromtheroad.ford.com/content/dam/fordmediasite/us/en/library/2025/specs/2025_Ford_Ranger_Technical_Specifications.pdf",
};

const PASSENGER_BANDS: Readonly<Record<"seatHeight", IAutoMovieModelBand>> = {
  seatHeight: AutoMovieArchetypeDraw.band("m", 0.127, 0.405, {
    type: "web",
    title: "SAE J1100 (2001)",
    address: "https://archive.org/stream/gov.law.sae.j1100.2001/sae.j1100.2001_djvu.txt",
    reads: "class A seat height H30, 127 to 405 mm",
  }),
};

export const CAR_BANDS: Readonly<Record<CarKind, Readonly<Partial<Record<CarDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
  hatchback: { ...CAR_BANDS_SHARED, ...PASSENGER_BANDS },
  sedan: { ...CAR_BANDS_SHARED, ...PASSENGER_BANDS },
  van: {
    ...CAR_BANDS_SHARED,
    steeringRatio: AutoMovieArchetypeDraw.value("", 15.7, noted(TRANSIT_SOURCE, "ratio 15.7:1")),
    sideDoorWidth: AutoMovieArchetypeDraw.value("m", 1.03, noted(TRANSIT_SOURCE, "side door aperture width")),
  },
  pickup: {
    ...CAR_BANDS_SHARED,
    length: AutoMovieArchetypeDraw.value("m", 210.6 * AutoMovieArchetypeUnits.INCH, RANGER_SOURCE),
    width: AutoMovieArchetypeDraw.value("m", 75.5 * AutoMovieArchetypeUnits.INCH, noted(RANGER_SOURCE, "width excluding mirrors")),
    wheelbase: AutoMovieArchetypeDraw.value("m", 128.7 * AutoMovieArchetypeUnits.INCH, RANGER_SOURCE),
    bedLength: AutoMovieArchetypeDraw.value("m", 59.6 * AutoMovieArchetypeUnits.INCH, noted(RANGER_SOURCE, "cargo bed length at floor")),
    bedWidth: AutoMovieArchetypeDraw.value("m", 62.4 * AutoMovieArchetypeUnits.INCH, noted(RANGER_SOURCE, "maximum width inside the box")),
  },
};
