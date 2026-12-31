import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { IRailPlatformBuild } from "./IRailPlatformBuild";

const FOOT = AutoMovieArchetypeUnits.FOOT;

const INCH = AutoMovieArchetypeUnits.INCH;

export const RAIL_PLATFORM_BUILD: Readonly<IRailPlatformBuild> = {
  vehicleWidth: 126 * INCH,
  gap: 0.075,
  height: 40 * INCH,
  length: 75 * FOOT,
  depth: 11 * FOOT,
  strip: FOOT,
  density: 2200,
};
