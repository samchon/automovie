import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const COOKER_RANGE_SOURCE = {
  type: "web" as const,
  title: "Bosch, freestanding cooker heights and width (HKA090150, HKR39C250)",
  address: "https://www.bosch-home.co.uk/" as const,
};

const COOKER_DEPTH_SOURCE = {
  type: "web" as const,
  title: "Bosch HLS79R350A, 600 mm deep, net 63.7 kg",
  address: "https://media3.bsh-group.com/Documents/specsheet/en-AU/HLS79R350A.pdf" as const,
  reads: "p. 1",
};

const RANGE_UNITS: Readonly<
  Record<"depth" | "height" | "mass" | "width", AutoMovieModelUnit>
> = {
  depth: "m",
  height: "m",
  mass: "kg",
  width: "m",
};

const RANGE_BANDS: Readonly<
  Partial<Record<"depth" | "height" | "mass" | "width", IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  height: AutoMovieArchetypeDraw.band("m", 0.85, 0.92, COOKER_RANGE_SOURCE),
  width: AutoMovieArchetypeDraw.value("m", 0.6, COOKER_RANGE_SOURCE),
  depth: AutoMovieArchetypeDraw.value("m", 0.6, COOKER_DEPTH_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 63.7, COOKER_DEPTH_SOURCE),
};

const RANGE_BUILD = {
  plinth: 0.1,
  fascia: 0.1,
  door: 0.05,
  wall: 0.04,
  gap: 0.003,
  swing: 90,
  rack: { height: 0.2, thickness: 0.01 },
  handle: { length: 0.44, radius: 0.01, mount: 0.006, drop: 0.05, reach: 0.03 },
  knob: {
    radius: 0.018,
    length: 0.025,
    turn: 270,
    mark: { width: 1 / 6, height: 1, depth: 0.001 },
  },
  ring: 0.003,
  zones: [
    { diameter: 0.145, x: -1 / 4, z: 1 / 4, knob: -0.3 },
    { diameter: 0.145, x: 1 / 4, z: 1 / 4, knob: -0.1 },
    { diameter: 0.18, x: -1 / 4, z: -1 / 4, knob: 0.1 },
    { diameter: 0.21, x: 1 / 4, z: -1 / 4, knob: 0.3 },
  ],
} as const;

const RANGE_COLORS = {
  body: "#e9eae6",
  dark: "#3a3d42",
  metal: "#b9bcc0",
  knob: "#55595f",
} as const;

/** Single-export static tables for `AutoMovieArchetypeRange`. */
export const RANGE_CONSTANTS = {
  RANGE_UNITS,
  RANGE_BANDS,
  RANGE_BUILD,
  RANGE_COLORS,
};
