import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const WINDOW_HANDLE: IAutoMovieModelBand = AutoMovieArchetypeDraw.band("m", 0.38, 1.22, {
  type: "web" as const,
  title: "2010 ADA Standards 308.2.1 forward reach range",
  address: "https://www.access-board.gov/ada/chapter/ch03/" as const,
});

const WINDOW_BUILD = {
  rail: 0.08,
  depth: 0.03,
  pane: 0.003175,
  wall: 0.12,
  frame: 0.1,
  handle: { radius: 0.008, length: 0.1, inset: 0.07, rise: 0.04, stand: 0.02, mount: 0.005 },
} as const;

const WINDOW_COLORS = {
  frame: "#d8d2c4",
  glass: "#a9c8d8",
  handle: "#55595f",
} as const;

const WINDOW_SASHES = {
  casement: null,
  hung: "height",
  sliding: "width",
} as const;

const WINDOW_UNITS: Readonly<
  Record<
    "width" | "height" | "sillHeight" | "handleHeight" | "swing" | "travel" | "mass" | "fractureEnergy",
    AutoMovieModelUnit
  >
> = {
  width: "m",
  height: "m",
  sillHeight: "m",
  handleHeight: "m",
  swing: "degrees",
  travel: "m",
  mass: "kg",
  fractureEnergy: "J",
};

const WINDOW_BANDS: Readonly<
  Record<"casement" | "hung" | "sliding", Readonly<Partial<Record<keyof typeof WINDOW_UNITS, IAutoMovieModelBand>>>>
> = {
  casement: { handleHeight: WINDOW_HANDLE },
  hung: {},
  sliding: { handleHeight: WINDOW_HANDLE },
};

/** Single-export static tables for `AutoMovieArchetypeWindow`. */
export const WINDOW_CONSTANTS = {
  WINDOW_BUILD,
  WINDOW_COLORS,
  WINDOW_SASHES,
  WINDOW_UNITS,
  WINDOW_BANDS,
};
