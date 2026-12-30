import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { RAIL_CARRIAGE_REFERENCE } from "./RAIL_CARRIAGE_REFERENCE";

const { FOOT, INCH, POUND } = AutoMovieArchetypeUnits;
const LEAF: number = 27 * INCH;
const PLATFORM = [
  { id: "rearDoor", station: -25 * FOOT },
  { id: "door", station: 0 },
  { id: "frontDoor", station: 25 * FOOT },
] as const;

/**
 * The build of a rapid-transit middle car. Its length, width, heights,
 * three doorways a side, seats, gauge, two trucks, wheels and weight are those of the design
 * named below, and the pole lies in the range of rail diameters that Access
 * Board §1192.57(c) gives. Every other figure is estimated.
 *
 * @reference [SCRTD 1968 metro rail preliminary design criteria](https://libraryarchives.metro.net/DPGTL/scrtd/1968-metro-rail-preliminary-design-criteria-and-outline-specifications.pdf):
 *   §II.C.3 to 5 and II.C.10 carriage dimensions and door clearances.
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
  doorways: {
    platform: PLATFORM,
    far: [
      { id: "farDoor0", station: PLATFORM[0].station },
      { id: "farDoor1", station: PLATFORM[1].station },
      { id: "farDoor2", station: PLATFORM[2].station },
    ],
  },
  door: {
    leaf: LEAF,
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
  },
  // Past the open leaves of the first two doorways.
  rows: PLATFORM.slice(0, 2).map(({ station }) => ({
    station: sum<never>(station, sum<never>(scaled<never>(2, LEAF), 0.11)),
    count: 6,
  })),
  pole: { diameter: 1.375 * INCH, inboard: 0.47, beyondDoor: 0.16 },
  overhead: { length: 9, height: 1.9 },
  trucks: [
    { id: "rearTruck", station: -26 * FOOT },
    { id: "frontTruck", station: 26 * FOOT },
  ],
  truck: {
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
  // Estimated for 8 mm of glass in a wall of 40, beside a body whose sheet walls weigh some
  // 314 kg/m³ as they are drawn.
  glassDensity: 1.66,
};
