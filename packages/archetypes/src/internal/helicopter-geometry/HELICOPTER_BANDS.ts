import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { noted } from "../authored-measures/noted";
import { together } from "../authored-measures/together";

/** EASA's type-certificate data sheet for the R44, section 2, model R44 II. */
const EASA: IAutoMovieModelSource = {
  type: "web",
  title: "EASA TCDS EASA.IM.R.121, issue 07, 8 January 2025, section 2",
  address: "https://www.easa.europa.eu/en/downloads/7929/en",
  reads: "R44 II",
};

/** Robinson's own specification sheet for the R44 Raven II. */
const ROBINSON: IAutoMovieModelSource = {
  type: "web",
  title: "Robinson Helicopter Company, R44 Raven II specifications",
  address: "https://www.robinsonheli.com/helicopters/r44-raven-ii-clipper-ii",
};

/**
 * The Robinson R44 II's length, hull width, height and rotor diameters, fixed
 * by its type, and its mass from the empty weight to the maximum.
 */
export const HELICOPTER_BANDS: Readonly<
  Record<AutoMovieArchetypeHelicopter.DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>
> = {
  length: AutoMovieArchetypeBand.value(
    "m",
    11.66,
    noted(EASA, "4.1 length 11.66 m"),
  ),
  width: AutoMovieArchetypeBand.value(
    "m",
    1.28,
    noted(EASA, "4.1 width hull 1.28 m"),
  ),
  height: AutoMovieArchetypeBand.value(
    "m",
    3.28,
    noted(EASA, "4.1 height 3.28 m"),
  ),
  rotor: AutoMovieArchetypeBand.value(
    "m",
    10.06,
    noted(EASA, "4.2 main rotor diameter 10.06 m"),
  ),
  tailRotor: AutoMovieArchetypeBand.value(
    "m",
    1.47,
    noted(EASA, "4.3 tail rotor diameter 1.47 m"),
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    683,
    1134,
    together(
      noted(ROBINSON, "approximate empty weight 1505 lb (683 kg)"),
      noted(EASA, "12. maximum mass 1 134 kg"),
    ),
  ),
};
