import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";

/** Cessna 172S Pilot’s Operating Handbook, section 1, 174 square feet. */
const WING_AREA: number = 174 * 0.3048 ** 2;

/** EASA's type-certificate data sheet for the Cessna 172 series. */
const EASA: string =
  "EASA TCDS A.024, Cessna 172 series, model 172S (https://www.easa.europa.eu/es/downloads/7423/en)";

/** AOPA's Cessna 172 fact sheet. */
const AOPA: string =
  "AOPA aircraft fact sheet, Cessna 172 (https://www.aopa.org/go-fly/aircraft-and-ownership/aircraft-fact-sheets/cessna-172)";

/**
 * The Cessna 172S Skyhawk SP's overall length, span and height, fixed by its
 * type, and its mass from a typical empty weight to the maximum takeoff
 * weight.
 */
export const AIRCRAFT_BANDS: Readonly<
  Record<AutoMovieArchetypeAircraft.DrawnDimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    8.28,
    8.28,
    `${AOPA}: length 27 ft 2 in (8.28 m)`,
  ),
  span: AutoMovieArchetypeBand.metres(
    11,
    11,
    `${EASA}: span 10.9982 m (36.08 ft)`,
  ),
  height: AutoMovieArchetypeBand.metres(
    2.72,
    2.72,
    `${AOPA}: height 8 ft 11 in (2.72 m)`,
  ),
  wingArea: AutoMovieArchetypeBand.of(
    "m2",
    WING_AREA,
    WING_AREA,
    "Cessna 172S Pilot’s Operating Handbook, section 1, wing area 174 sq ft",
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    744,
    1157,
    `${AOPA}: empty weight from 1,641 lb (744 kg); ${EASA}: maximum takeoff weight 1157 kg (2550 lb)`,
  ),
};
