import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { VEHICLE_LENS_LIGHT } from "../vehicle-structures/VEHICLE_LENS_LIGHT";
import { shellDensity } from "../vehicle-structures/shellDensity";
import type { ICarBuild } from "./ICarBuild";

/**
 * What a car is built to where its author states nothing. Every figure is an
 * estimate but a van's rear doors' opening and the tailgate's, a quarter turn
 * from shut to level.
 *
 * @reference [Ford, 2016 Transit brochure](https://s3.amazonaws.com/cdn.autoipacket.com/brochures/ford/2016/transit.pdf):
 *   the full 180 degrees of the regular wheelbase's rear doors.
 */
export const CAR_BUILD: Readonly<ICarBuild> = {
  sheet: {
    skin: 0.04,
    liner: 0.01,
    lip: 0.03,
    roof: 0.04,
    bumper: 0.12,
    floor: 0.12,
    pane: 0.005,
    wall: 0.065,
    rear: 0.04,
    partition: 0.04,
    bed: 0.06,
  },
  lamps: {
    margin: 0.03,
    proud: 0.005,
    head: { width: 0.3, height: 0.6 },
    front: 0.07,
    rear: { width: 0.2, height: 0.12, below: 0.1, indicator: 0.05 },
    beam: { intensity: 15000, range: 80, cone: 30, full: 8 },
    lenses: VEHICLE_LENS_LIGHT,
  },
  bonnet: { lid: 0.03, inset: 0.02, perch: 0.25 },
  engine: { width: 0.7, height: 0.7, gap: 0.05 },
  // Inside the glass of the doors, which goes down within their leaves.
  pillar: { radius: 0.03, inset: 0.07, lean: 0.35 },
  wiper: {
    pivots: { driver: 0.95, passenger: 0 },
    foot: 0.06,
    wide: 0.85,
    high: 0.85,
    spindle: 0.012,
    arm: 0.006,
    blade: { radius: 0.006, gap: 0.001, from: 0.2, held: 0.6 },
    sweep: 88,
  },
  hub: { cap: 0.01, share: 1.6, width: 0.05 },
  door: {
    panel: 0.06,
    skin: 0.02,
    glass: 0.01,
    inset: 0.03,
    gap: 0.005,
    rebate: 0.01,
    rod: 0.01,
    // Behind the rod 25 mm, and 22 mm under it and over it, for a finger 20 mm thick.
    pocket: { depth: 0.045, height: 0.064 },
  },
  handle: { drop: 0.08, aft: 0.14, length: 0.12 },
  sliding: {
    // A door's pocket and a sheet of 10 mm that closes it.
    panel: 0.055,
    seal: { thickness: 0.01, lap: 0.02 },
    // Less than the shut line behind the leaf, whose rear edge is still in its opening.
    release: 0.0035,
    groove: 0.05,
    // It still reaches 3 mm into the groove once the leaf has come out by its thickness and a gap.
    arm: { depth: 0.063, height: 0.03, length: 0.06 },
  },
  // Behind the rod 25 mm, as in a door's pocket.
  cargoHandle: { mount: 0.02, depth: 0.045, standoff: 0.035 },
  opening: { cargoDoors: 180, tailgate: 90 },
  boot: { sedanLid: 0.03, hatchLid: 0.04, inset: 0.02, load: 0.1 },
  seat: {
    width: 0.5,
    depth: 0.48,
    cushion: 0.12,
    backHeight: 0.6,
    backDepth: 0.1,
    offset: 0.1,
    gap: 0.01,
    besideWheelhouse: 0.01,
    besideReel: 0.12,
  },
  steering: { rim: 0.03, spoke: 0.008, column: 0.02, length: 0.3 },
  horn: { hub: 0.05, back: 0.02, face: 0.008, pad: 0.055, thickness: 0.02, room: 0.002 },
  stalk: { radius: 0.007, behind: 0.06, root: 0.018, tip: 0.14, grip: 0.04, swing: 10 },
  shroud: { width: 0.17, depth: 0.1, far: 0.22, near: 0.1 },
  ignition: { radius: 0.018, x: -0.06, z: -0.028, length: 0.027, turn: 90 },
  pedal: {
    accelerator: { width: 0.05, depth: 0.08 },
    foot: { width: 0.07, depth: 0.06 },
    thickness: 0.01,
    stem: 0.008,
    guide: 0.014,
    bore: 0.0095,
    clear: 0.075,
    held: 0.03,
    past: 0.005,
    stay: 0.01,
  },
  console: { width: 0.16, height: 0.3, length: 0.6, ahead: 0.15 },
  gear: { radius: 0.012, height: 0.16, ahead: 0.15, knob: 0.025, knobLength: 0.05 },
  parking: {
    radius: 0.01,
    beside: 0.05,
    behind: 0.15,
    rise: 0.09,
    ahead: 0.05,
    sleeve: 0.016,
    sleeveStart: 0.5,
    grip: 0.1,
    button: [0.028, 0.008, 0.024],
    holds: 0.3,
  },
  mirror: {
    width: 0.235,
    height: 0.06,
    glass: 0.004,
    housing: [0.25, 0.075, 0.025],
    ahead: 0.35,
    below: 0.12,
    stem: 0.006,
  },
  doorMirror: {
    width: 0.145,
    height: 0.105,
    glass: 0.004,
    housing: [0.16, 0.12, 0.07],
    outside: 0.14,
    behind: 0.12,
    arm: 0.015,
    root: 0.03,
  },
  latch: {
    thickness: 0.01,
    height: 0.022,
    length: 0.09,
    drop: 0.18,
    ahead: 0.6,
    stemAhead: 0.035,
    stem: 0.0045,
    cup: 0.012,
    bore: 0.0055,
    foot: 0.004,
    held: 0.006,
    off: 0.009,
    release: 0.5,
  },
  belt: {
    inside: 0.035,
    clear: 0.04,
    aheadPillar: 0.035,
    aheadPartition: 0.07,
    guideHeight: 0.9,
    rest: 0.2,
    // Narrow enough to stay 20 mm off the door leaf beside it.
    reel: [0.044, 0.08, 0.06],
    guide: [0.02, 0.05, 0.06],
    lower: [0.04, 0.05, 0.008],
    buckle: { width: 0.035, depth: 0.05, height: 0.07 },
    fit: 0.001,
    button: { x: 0.011, width: 0.008, height: 0.02, depth: 0.03, press: 0.002 },
    stalk: 0.008,
    front: { ahead: 0.12, beside: 0.0225, below: 0.02 },
    rear: { apart: 0.15, ahead: 0.06, above: 0.01, sunk: 0.03 },
  },
  density: {
    // 5 mm of glass in a pane of 10.
    glass: shellDensity(MATERIAL_DENSITIES.glass, 0.5),
    cloth: shellDensity(MATERIAL_DENSITIES.foamRubber),
    metal: shellDensity(MATERIAL_DENSITIES.aluminium),
    // A tyre holds air round its rim, and an engine has bores and passages.
    tyre: shellDensity(MATERIAL_DENSITIES.rubber, 0.25),
    engine: shellDensity(MATERIAL_DENSITIES.aluminium, 0.3),
  },
};
