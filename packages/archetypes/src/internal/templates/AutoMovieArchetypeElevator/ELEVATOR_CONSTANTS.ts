import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const ADA = { type: "web" as const, title: "2010 ADA Standards 407.4.1", address: "https://www.access-board.gov/ada/chapter/ch04/" as const };
const KONE = { type: "web" as const, title: "KONE MonoSpace planning guide", address: "https://www.kone.co.uk/" as const };

const ELEVATOR_BUILD = { wall: 0.05, leaf: 0.03, mass: 750 } as const;
const ELEVATOR_COLORS = {
  walls: "#9aa1a8",
  floor: "#5d6166",
  doors: "#c3c8cd",
  landing: "#d9d5cc",
  plates: "#b9bec4",
  buttons: "#e6e8ea",
} as const;
const ELEVATOR_UNITS: Readonly<
  Record<
    | "width" | "depth" | "returnDepth" | "door" | "height" | "doorHeight" | "callHeight"
    | "frame" | "leafGap" | "stationWidth" | "stationHeight" | "stationDepth"
    | "callButton" | "callTravel" | "buttonGap" | "panelPlate" | "panelMargin" | "mass",
    AutoMovieModelUnit
  >
> = {
  width: "m", depth: "m", returnDepth: "m", door: "m", height: "m", doorHeight: "m", callHeight: "m",
  frame: "m", leafGap: "m", stationWidth: "m", stationHeight: "m", stationDepth: "m",
  callButton: "m", callTravel: "m", buttonGap: "m", panelPlate: "m", panelMargin: "m", mass: "kg",
};
const ELEVATOR_REFERENCE = {
  width: 2.03,
  depth: 1.37,
  returnDepth: 1.295,
  door: 1.0,
  height: 2.4,
  doorHeight: 2.1,
  callHeight: 1.067,
  frame: 0.05,
  leafGap: 0.01,
  stationWidth: 0.058,
  stationHeight: 0.18,
  stationDepth: 0.015,
  callButton: 0.035,
  callTravel: 0.003,
  buttonGap: 0.0005,
  panelPlate: 0.012,
  panelMargin: 0.02,
  mass: 750,
} as const;
const ELEVATOR_BANDS: Readonly<Partial<Record<keyof typeof ELEVATOR_UNITS, IAutoMovieModelBand>>> = {
  door: AutoMovieArchetypeDraw.band("m", 1.049, 1.065, { ...ADA, reads: "407.4.1 power-operated door clear width" }),
  callHeight: AutoMovieArchetypeDraw.band("m", 0.38, 1.22, { ...ADA, reads: "407.2.1.1 call controls within reach range" }),
  width: AutoMovieArchetypeDraw.band("m", 2.03, 2.5, KONE),
  depth: AutoMovieArchetypeDraw.band("m", 1.37, 2.4, KONE),
};

export const ELEVATOR_CONSTANTS = { ELEVATOR_BUILD, ELEVATOR_COLORS, ELEVATOR_UNITS, ELEVATOR_REFERENCE, ELEVATOR_BANDS };
