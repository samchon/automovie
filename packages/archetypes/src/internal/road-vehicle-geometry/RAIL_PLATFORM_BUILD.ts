import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailPlatform } from "../../models/vehicles/rail/AutoMovieArchetypeRailPlatform";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { RAIL_CARRIAGE_BUILD } from "./RAIL_CARRIAGE_BUILD";

const { FOOT } = AutoMovieArchetypeUnits;

/**
 * The platform beside one rapid-transit car. Its clear depth and the width of
 * its edge strip are those of the design named below, and its gap lies inside
 * the three inches that Access Board §1192.53(d) allows for level boarding.
 *
 * @reference Southern California Rapid Transit District, 1968 metro rail
 *   preliminary design criteria and outline specifications, §III.C,
 *   https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf
 */
export const RAIL_PLATFORM_BUILD: Readonly<AutoMovieArchetypeRailPlatform.IBuild> =
  {
    vehicleWidth: RAIL_CARRIAGE_BUILD.width,
    gap: 0.075,
    height: RAIL_CARRIAGE_BUILD.floor,
    length: RAIL_CARRIAGE_BUILD.length,
    depth: 11 * FOOT,
    strip: FOOT,
    density: MATERIAL_DENSITIES.concrete,
    stripColor: "#e4b63a",
    deckColor: "#a6a29b",
  };
