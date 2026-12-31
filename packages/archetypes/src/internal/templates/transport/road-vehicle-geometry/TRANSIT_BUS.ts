import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeTransitBus } from "../../../../templates/vehicles/AutoMovieArchetypeTransitBus";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { VEHICLE_LENS_LIGHT } from "../vehicle-structures/VEHICLE_LENS_LIGHT";

const { INCH }: typeof AutoMovieArchetypeUnits = AutoMovieArchetypeUnits;
const TYRE = 0.305;
// The 22.5 in rim's radius and the 70-series sidewall over the tyre's width.
const RADIUS = sum<never>(scaled<never>(0.5, 22.5 * INCH), scaled<never>(0.7, TYRE));

/**
 * How the bus is made where its author states nothing else, metres. The
 * references below give the 40 ft 2 in body, its 102 in width, the bumpers that
 * fill its 41 ft envelope, the height over the diesel model's air conditioner,
 * the 95 in headroom, the wheelbase, the 305/70R22.5 tyre, the curb weight and
 * the pole. Every other figure is estimated. The front wheel housing leaves the
 * steered tyre its turn to the lock.
 *
 * @reference [New Flyer, Xcelsior brochure, 2020, 40-foot model](https://www.newflyer.com/site-content/uploads/2020/01/NF_Xcelsior_2020-web.pdf):
 *   the envelope, the headroom, the wheelbase, the tyre and the curb weight.
 * @reference [U.S. Access Board, 36 CFR 1192.29(b)](https://www.access-board.gov/ada/vehicles/subpart-b/):
 *   a handrail 1 1/4 to 1 1/2 in across, whose middle `pole` takes.
 */
export const TRANSIT_BUS: Readonly<AutoMovieArchetypeTransitBus.IBuild> = {
  length: 482 * INCH,
  width: 102 * INCH,
  height: 126 * INCH,
  floor: 14 * INCH,
  ceiling: 95 * INCH,
  floorThickness: 0.16,
  roofThickness: 0.27,
  wall: 0.075,
  endWall: 0.07,
  skirt: 0.18,
  threshold: 0.39,
  bumper: { length: 5 * INCH, height: 0.25, below: 0.025 },
  axle: { front: 3.5, wheelbase: 283.75 * INCH },
  tyre: { width: TYRE, radius: RADIUS, inset: 0.03 },
  hub: { radius: 0.21, inside: 0.01, proud: 0.018 },
  housing: {
    front: { along: 0.1, across: 0.42 },
    rear: { along: 0.055, across: 0.2 },
    over: 0.055,
    sheet: 0.04,
  },
  doorways: [
    { id: "front", station: 5.05, pole: -1 },
    { id: "rear", station: -1.35, pole: 1 },
  ],
  door: {
    leaf: 0.45,
    height: 2.06,
    panel: 0.98,
    cap: 0.12,
    thickness: 0.035,
    gap: 0.0175,
  },
  window: { sill: 0.93, endSill: 1.02, pitch: 1.45, post: 0.07 },
  lamp: {
    width: 0.32,
    height: 0.15,
    depth: 0.035,
    inset: 0.17,
    above: 0.295,
    indicator: 0.07,
    beam: { intensity: 15000, range: 80, cone: 30, full: 8 },
    lenses: VEHICLE_LENS_LIGHT,
  },
  cooler: { width: 1.65, length: 2.6, start: -2.95 },
  seat: {
    height: 0.46,
    width: 0.41,
    depth: 0.43,
    back: 0.46,
    cushion: 0.06,
    backThickness: 0.07,
    gap: 0.012,
    support: { width: 0.1, depth: 0.26 },
  },
  rows: {
    street: [-2.42, -1.57, -0.72, 0.13, 0.98, 1.83, 2.68],
    curb: [-2.42, 0.98, 1.83, 2.68],
    seat: 4,
  },
  pole: { diameter: 1.375 * INCH, across: 0.63, beyondDoor: 0.18 },
  overhead: { across: 0.3, start: -2.2, end: 3.4, height: 1.9 },
  reader: {
    across: 0.6,
    station: 5.72,
    post: { diameter: 0.05, height: 1 },
    head: { width: 0.14, height: 0.18, depth: 0.12 },
  },
  mass: 27_750 * AutoMovieArchetypeUnits.POUND,
  // Estimated for 6 mm of glass in a wall of 75, beside a body whose sheet walls weigh some
  // 314 kg/m夷 as they are drawn.
  glassDensity: 0.662,
};
