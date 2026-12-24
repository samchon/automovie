import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";
import { APPLIANCE_COOKERS } from "./APPLIANCE_COOKERS";
import { APPLIANCE_FRIDGE } from "./APPLIANCE_FRIDGE";
import { APPLIANCE_MICROWAVE } from "./APPLIANCE_MICROWAVE";
import { APPLIANCE_WASHER } from "./APPLIANCE_WASHER";

const DRUM =
  "Bosch WAN28255GB, a drum of 65 l (https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf): 474.6 mm deep behind an authored 203.3 mm from the axis to each of eight sides";

const PORTHOLE =
  "Bosch WAN282X0GB, the 30 cm porthole of a related machine (https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN282X0GB.pdf), halved";

const COOKER = "Bosch HLS79R350A, 600 mm deep, net 63.7 kg (https://media3.bsh-group.com/Documents/specsheet/en-AU/HLS79R350A.pdf, p. 1)";

/** The band of each free dimension, by kind. */
export const APPLIANCE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeAppliance.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeAppliance.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  refrigerator: {
    height: AutoMovieArchetypeBand.metres(1.86, 1.86, APPLIANCE_FRIDGE),
    width: AutoMovieArchetypeBand.metres(0.6, 0.6, APPLIANCE_FRIDGE),
    depth: AutoMovieArchetypeBand.metres(0.66, 0.66, APPLIANCE_FRIDGE),
    pullHeight: AutoMovieArchetypeBand.metres(
      ADA_RANGES.hardware.low,
      ADA_RANGES.hardware.high,
      `Authored: the maker states no height for the handle, so it takes the range of a door's hardware, ${ADA_RANGES.hardware.source}`,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 62, 62, APPLIANCE_FRIDGE),
  },
  cooker: {
    height: AutoMovieArchetypeBand.metres(0.85, 0.92, APPLIANCE_COOKERS),
    width: AutoMovieArchetypeBand.metres(0.6, 0.6, APPLIANCE_COOKERS),
    depth: AutoMovieArchetypeBand.metres(0.6, 0.6, COOKER),
    mass: AutoMovieArchetypeBand.of("kg", 63.7, 63.7, COOKER),
  },
  microwave: {
    height: AutoMovieArchetypeBand.metres(0.26, 0.26, APPLIANCE_MICROWAVE),
    width: AutoMovieArchetypeBand.metres(0.442, 0.442, APPLIANCE_MICROWAVE),
    depth: AutoMovieArchetypeBand.metres(0.345, 0.345, APPLIANCE_MICROWAVE),
    cavityHeight: AutoMovieArchetypeBand.metres(0.18, 0.18, APPLIANCE_MICROWAVE),
    cavityWidth: AutoMovieArchetypeBand.metres(0.28, 0.28, APPLIANCE_MICROWAVE),
    cavityDepth: AutoMovieArchetypeBand.metres(0.3, 0.3, APPLIANCE_MICROWAVE),
    mass: AutoMovieArchetypeBand.of("kg", 12.2, 12.2, APPLIANCE_MICROWAVE),
  },
  washingMachine: {
    height: AutoMovieArchetypeBand.metres(0.845, 0.845, APPLIANCE_WASHER),
    width: AutoMovieArchetypeBand.metres(0.598, 0.598, APPLIANCE_WASHER),
    depth: AutoMovieArchetypeBand.metres(0.59, 0.59, APPLIANCE_WASHER),
    door: AutoMovieArchetypeBand.metres(
      0.459,
      0.459,
      `${APPLIANCE_WASHER}: the door opened square projects its own width, 1049 less 590 mm`,
    ),
    drumFlat: AutoMovieArchetypeBand.metres(0.2033, 0.2033, DRUM),
    drumDepth: AutoMovieArchetypeBand.metres(0.4746, 0.4746, DRUM),
    lipRadius: AutoMovieArchetypeBand.metres(0.15, 0.15, PORTHOLE),
    mass: AutoMovieArchetypeBand.of("kg", 66.3, 66.3, APPLIANCE_WASHER),
  },
};
