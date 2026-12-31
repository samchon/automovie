import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const FRIDGE_SOURCE = {
  type: "web" as const,
  title: "Bosch, KGN36NL30M fridge-freezer specification",
  address: "https://bosch-home.com/ae/en/mkt-product/fridges-freezers/fridge-freezers/freestanding-fridge-freezers-with-freezer-at-bottom/KGN36NL30M" as const,
};

const REFRIGERATOR_UNITS: Readonly<
  Record<"depth" | "height" | "mass" | "pullHeight" | "width", AutoMovieModelUnit>
> = {
  depth: "m",
  height: "m",
  mass: "kg",
  pullHeight: "m",
  width: "m",
};

const REFRIGERATOR_BANDS: Readonly<
  Partial<Record<"depth" | "height" | "mass" | "pullHeight" | "width", IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  height: AutoMovieArchetypeDraw.value("m", 1.86, FRIDGE_SOURCE),
  width: AutoMovieArchetypeDraw.value("m", 0.6, FRIDGE_SOURCE),
  depth: AutoMovieArchetypeDraw.value("m", 0.66, FRIDGE_SOURCE),
  pullHeight: AutoMovieArchetypeDraw.band("m", 0.865, 1.22, {
    type: "estimate",
    reason: "the maker states no height for the handle, so it takes the range that the 2010 ADA Standards 404.2.7 give the hardware of a door",
  }),
  mass: AutoMovieArchetypeDraw.value("kg", 62, FRIDGE_SOURCE),
};

const REFRIGERATOR_BUILD = {
  freezer: 87 / 302,
  shelves: 4,
  swing: 90,
  wall: 0.04,
  door: 0.05,
  glass: 0.006,
  density: 173.5,
  glassDensity: 2500,
  handleDensity: 2700,
  handle: { radius: 0.0125, length: 0.3, reach: 0.04, mount: 0.008 },
} as const;

const REFRIGERATOR_COLORS = {
  body: "#e9eae6",
  metal: "#b9bcc0",
  shelf: "#cfe3e8",
} as const;

/** Single-export static tables for `AutoMovieArchetypeRefrigerator`. */
export const REFRIGERATOR_CONSTANTS = {
  REFRIGERATOR_UNITS,
  REFRIGERATOR_BANDS,
  REFRIGERATOR_BUILD,
  REFRIGERATOR_COLORS,
};
