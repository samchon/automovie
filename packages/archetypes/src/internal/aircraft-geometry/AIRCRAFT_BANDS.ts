import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { noted } from "../authored-measures/noted";
import { together } from "../authored-measures/together";

/** Cessna 172S Pilot’s Operating Handbook, section 1, 174 square feet. */
const WING_AREA: number = 174 * (0.3048 * 0.3048);

/** EASA's type-certificate data sheet for the Cessna 172 series. */
const EASA: IAutoMovieModelSource = {
  type: "web",
  title: "EASA TCDS A.024, Cessna 172 series, model 172S",
  address: "https://www.easa.europa.eu/es/downloads/7423/en",
};

/** AOPA's Cessna 172 fact sheet. */
const AOPA: IAutoMovieModelSource = {
  type: "web",
  title: "AOPA aircraft fact sheet, Cessna 172",
  address: "https://www.aopa.org/go-fly/aircraft-and-ownership/aircraft-fact-sheets/cessna-172",
};

/**
 * The Cessna 172S Skyhawk SP's overall length, span and height, fixed by its
 * type, and its mass from a typical empty weight to the maximum takeoff
 * weight.
 */
export const AIRCRAFT_BANDS: Readonly<
  Record<AutoMovieArchetypeAircraft.DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>
> = {
  length: AutoMovieArchetypeBand.value(
    "m",
    8.28,
    noted(AOPA, "length 27 ft 2 in (8.28 m)"),
  ),
  span: AutoMovieArchetypeBand.value(
    "m",
    11,
    noted(EASA, "span 10.9982 m (36.08 ft)"),
  ),
  height: AutoMovieArchetypeBand.value(
    "m",
    2.72,
    noted(AOPA, "height 8 ft 11 in (2.72 m)"),
  ),
  wingArea: AutoMovieArchetypeBand.value(
    "m2",
    WING_AREA,
    {
      type: "document",
      title: "Textron Aviation, Cessna 172S Pilot's Operating Handbook",
      place: "section 1",
      reads: "wing area 174 sq ft",
    },
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    744,
    1157,
    together(
      noted(AOPA, "empty weight from 1,641 lb (744 kg)"),
      noted(EASA, "maximum takeoff weight 1157 kg (2550 lb)"),
    ),
  ),
};
