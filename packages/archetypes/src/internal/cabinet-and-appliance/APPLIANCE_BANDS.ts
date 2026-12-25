import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { ADA_RANGES } from "../building-access/ADA_RANGES";
import { APPLIANCE_COOKERS } from "./APPLIANCE_COOKERS";
import { APPLIANCE_FRIDGE } from "./APPLIANCE_FRIDGE";
import { APPLIANCE_MICROWAVE } from "./APPLIANCE_MICROWAVE";
import { APPLIANCE_WASHER } from "./APPLIANCE_WASHER";

const DRUM: IAutoMovieModelSource = {
  type: "web",
  title: "Bosch WAN28255GB specification sheet",
  address: "https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf",
  reads: "a drum of 65 l, which is 474.6 mm deep where each of its eight sides stands 203.3 mm from the axis",
};

const PORTHOLE: IAutoMovieModelSource = {
  type: "web",
  title: "Bosch WAN282X0GB, the 30 cm porthole of a related machine",
  address: "https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN282X0GB.pdf",
  reads: "halved",
};

const COOKER: IAutoMovieModelSource = {
  type: "web",
  title: "Bosch HLS79R350A, 600 mm deep, net 63.7 kg",
  address: "https://media3.bsh-group.com/Documents/specsheet/en-AU/HLS79R350A.pdf",
  reads: "p. 1",
};

/** The band of each free dimension, by kind. */
export const APPLIANCE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeAppliance.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeAppliance.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  refrigerator: {
    height: AutoMovieArchetypeBand.value("m", 1.86, APPLIANCE_FRIDGE),
    width: AutoMovieArchetypeBand.value("m", 0.6, APPLIANCE_FRIDGE),
    depth: AutoMovieArchetypeBand.value("m", 0.66, APPLIANCE_FRIDGE),
    pullHeight: AutoMovieArchetypeBand.metres(
      ADA_RANGES.hardware.low,
      ADA_RANGES.hardware.high,
      {
        type: "estimate",
        reason: "the maker states no height for the handle, so it takes the range that the 2010 ADA Standards 404.2.7 give the hardware of a door",
      },
    ),
    mass: AutoMovieArchetypeBand.value("kg", 62, APPLIANCE_FRIDGE),
  },
  cooker: {
    height: AutoMovieArchetypeBand.metres(0.85, 0.92, APPLIANCE_COOKERS),
    width: AutoMovieArchetypeBand.value("m", 0.6, APPLIANCE_COOKERS),
    depth: AutoMovieArchetypeBand.value("m", 0.6, COOKER),
    mass: AutoMovieArchetypeBand.value("kg", 63.7, COOKER),
  },
  microwave: {
    height: AutoMovieArchetypeBand.value("m", 0.26, APPLIANCE_MICROWAVE),
    width: AutoMovieArchetypeBand.value("m", 0.442, APPLIANCE_MICROWAVE),
    depth: AutoMovieArchetypeBand.value("m", 0.345, APPLIANCE_MICROWAVE),
    cavityHeight: AutoMovieArchetypeBand.value("m", 0.18, APPLIANCE_MICROWAVE),
    cavityWidth: AutoMovieArchetypeBand.value("m", 0.28, APPLIANCE_MICROWAVE),
    cavityDepth: AutoMovieArchetypeBand.value("m", 0.3, APPLIANCE_MICROWAVE),
    mass: AutoMovieArchetypeBand.value("kg", 12.2, APPLIANCE_MICROWAVE),
  },
  washingMachine: {
    height: AutoMovieArchetypeBand.value("m", 0.845, APPLIANCE_WASHER),
    width: AutoMovieArchetypeBand.value("m", 0.598, APPLIANCE_WASHER),
    depth: AutoMovieArchetypeBand.value("m", 0.59, APPLIANCE_WASHER),
    door: AutoMovieArchetypeBand.value(
      "m",
      0.459,
      noted(APPLIANCE_WASHER, "the door opened square projects its own width, 1049 less 590 mm"),
    ),
    drumFlat: AutoMovieArchetypeBand.value("m", 0.2033, DRUM),
    drumDepth: AutoMovieArchetypeBand.value("m", 0.4746, DRUM),
    lipRadius: AutoMovieArchetypeBand.value("m", 0.15, PORTHOLE),
    mass: AutoMovieArchetypeBand.value("kg", 66.3, APPLIANCE_WASHER),
  },
};
