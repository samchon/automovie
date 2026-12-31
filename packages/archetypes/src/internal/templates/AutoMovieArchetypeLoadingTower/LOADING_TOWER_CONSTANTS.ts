import type { AutoMovieModelUnit } from "@automovie/interface";

const LOADING_TOWER_UNITS: Readonly<
  Record<
    | "width" | "depth" | "platformHeight" | "gangwayDepth" | "boardingHeight" | "boardingDepth"
    | "thickness" | "doorWidth" | "doorHeight" | "parapetHeight"
    | "wheelRadius" | "wheelWidth" | "wheelbase" | "hubRadius" | "hubReach" | "mass",
    AutoMovieModelUnit
  >
> = {
  width: "m", depth: "m", platformHeight: "m", gangwayDepth: "m", boardingHeight: "m", boardingDepth: "m",
  thickness: "m", doorWidth: "m", doorHeight: "m", parapetHeight: "m",
  wheelRadius: "m", wheelWidth: "m", wheelbase: "m", hubRadius: "m", hubReach: "m", mass: "kg",
};
const LOADING_TOWER_COLORS = {
  timber: "#71503a",
  floor: "#906b4a",
  trim: "#4b3930",
  hub: "#353130",
} as const;
const LOADING_TOWER_REFERENCE = {
  width: 2.2,
  depth: 2.3,
  platformHeight: 2.7,
  gangwayDepth: 0.95,
  boardingHeight: 0.35,
  boardingDepth: 0.85,
  thickness: 0.12,
  doorWidth: 1.23,
  doorHeight: 2.05,
  parapetHeight: 0.94,
  wheelRadius: 0.44,
  wheelWidth: 0.16,
  mass: 200,
} as const;

export const LOADING_TOWER_CONSTANTS = { LOADING_TOWER_UNITS, LOADING_TOWER_COLORS, LOADING_TOWER_REFERENCE };
