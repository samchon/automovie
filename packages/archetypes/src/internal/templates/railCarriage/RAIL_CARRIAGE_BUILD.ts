import { INCH } from "./INCH";
import type { IRailCarriageBuild } from "./IRailCarriageBuild";

const FOOT = 0.3048;

const POUND = 0.45359237;

const LEAF = 27 * INCH;

const PLATFORM_DOORWAYS = [
  { id: "rearDoor", station: -25 * FOOT },
  { id: "door", station: 0 },
  { id: "frontDoor", station: 25 * FOOT },
] as const;

export const RAIL_CARRIAGE_BUILD: Readonly<IRailCarriageBuild> = {
  length: 75 * FOOT,
  width: 2.65,
  height: 130 * INCH,
  floor: 1.016,
  ceiling: 86 * INCH,
  floorThickness: 0.18,
  wall: 0.04,
  endWall: 0.06,
  threshold: 0.36,
  doorways: {
    platform: PLATFORM_DOORWAYS,
    far: [
      { id: "farDoor0", station: PLATFORM_DOORWAYS[0].station },
      { id: "farDoor1", station: PLATFORM_DOORWAYS[1].station },
      { id: "farDoor2", station: PLATFORM_DOORWAYS[2].station },
    ],
  },
  door: { leaf: LEAF, height: 2.03, lower: 1.04, cap: 0.15, thickness: 0.03, inset: 0.06, liner: 0.025, linerInset: 0.1125 },
  window: { sill: 0.96, lintel: 0.12, pitch: 1.5, post: 0.1 },
  seat: { width: 22 * INCH, depth: 0.42, back: 0.48, backThickness: 0.08, pad: 0.07, pitch: 32 * INCH },
  rows: PLATFORM_DOORWAYS.slice(0, 2).map(({ station }) => ({ station: station + 2 * LEAF + 0.11, count: 6 })),
  pole: { diameter: 1.375 * INCH, inboard: 0.47, beyondDoor: 0.16 },
  overhead: { length: 9, height: 1.9 },
  trucks: [
    { id: "rearTruck", station: -26 * FOOT, axles: 2 },
    { id: "frontTruck", station: 26 * FOOT, axles: 2 },
  ],
  truck: {
    wheelbase: 90 * INCH, gauge: 56.5 * INCH, foot: 0.465, height: 0.23, width: 1.24, length: 2.6,
    bolster: 0.44, wheel: 15 * INCH, tread: 0.13, axle: 0.07, swing: 6,
  },
  coupler: { length: 0.35, width: 0.36, height: 0.18, shank: 0.6 },
  mass: 65_000 * POUND,
  glassDensity: 1.66,
};
