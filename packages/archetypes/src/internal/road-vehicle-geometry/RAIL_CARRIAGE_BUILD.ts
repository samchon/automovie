import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { shellDensity } from "../vehicle-structures/shellDensity";
import { RAIL_CARRIAGE_REFERENCE } from "./RAIL_CARRIAGE_REFERENCE";

const { FOOT, INCH, POUND } = AutoMovieArchetypeUnits;

/**
 * The build of a rapid-transit middle car. Its length, width, heights, doorways,
 * seats, gauge, trucks, wheels and weight are those of the design named below,
 * and the pole lies in the range of rail diameters that Access Board
 * §1192.57(c) gives. Every other figure is authored.
 *
 * @reference Southern California Rapid Transit District, 1968 metro rail
 *   preliminary design criteria and outline specifications, §II.C.3 to 5 and
 *   II.C.10,
 *   https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf
 */
export const RAIL_CARRIAGE_BUILD: Readonly<AutoMovieArchetypeRailCarriage.IBuild> = {
  length: 75 * FOOT,
  width: RAIL_CARRIAGE_REFERENCE.width,
  height: 130 * INCH,
  floor: RAIL_CARRIAGE_REFERENCE.floor,
  ceiling: 86 * INCH,
  floorThickness: 0.18,
  wall: 0.04,
  endWall: 0.06,
  threshold: 0.36,
  door: {
    pitch: 25 * FOOT,
    leaf: 27 * INCH,
    height: 2.03,
    lower: 1.04,
    cap: 0.15,
    thickness: 0.03,
    inset: 0.06,
    liner: 0.025,
    linerInset: 0.1125,
  },
  window: { sill: 0.96, lintel: 0.12, pitch: 1.5, post: 0.1 },
  seat: {
    width: 22 * INCH,
    depth: 0.42,
    back: 0.48,
    backThickness: 0.08,
    pad: 0.07,
    pitch: 32 * INCH,
    rows: 6,
    behindDoor: 0.11,
  },
  pole: { diameter: 1.375 * INCH, inboard: 0.47, beyondDoor: 0.16 },
  overhead: { length: 9, height: 1.9 },
  truck: {
    apart: 52 * FOOT,
    wheelbase: 90 * INCH,
    gauge: 56.5 * INCH,
    foot: 0.465,
    height: 0.23,
    width: 1.24,
    length: 2.6,
    bolster: 0.44,
    wheel: 15 * INCH,
    tread: 0.13,
    axle: 0.07,
    swing: 6,
  },
  coupler: { length: 0.35, width: 0.36, height: 0.18, shank: 0.6 },
  mass: 65_000 * POUND,
  // 8 mm of glass in a wall of 40.
  glassDensity: shellDensity(MATERIAL_DENSITIES.glass, 0.008 / 0.04),
  bodyColor: "#bfc8ce",
  underColor: "#363d46",
  glassColor: "#526d7e",
  seatColor: "#326878",
};
