import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";

/**
 * The build of a light helicopter with two rows of two seats.
 *
 * How far the blades turn is the Robinson R44 II's. Everything else is authored
 * and was not measured, the gearing too.
 *
 * @reference EASA, type-certificate data sheet EASA.IM.R.121, issue 07, model
 *   R44 II, https://www.easa.europa.eu/en/downloads/7929/en: section III.20,
 *   collective pitch of the main rotor 12.5 degrees total, pitch of the tail
 *   rotor 15.5 to 16.5 degrees with the right pedal and 18.5 to 19 with the left.
 */
export const HELICOPTER_BUILD: AutoMovieArchetypeHelicopter.IBuild = {
  mainRotor: { blades: 2, pitch: 12.5 },
  tailRotor: { blades: 2, left: 19, right: 16, gearing: 5.95, shaft: 0.03 },
  trailing: 0.002,
  engine: 0.75,
  skin: 0.03,
  glass: 0.005,
  waist: 0.45,
  door: {
    ahead: 0.05,
    front: 0.8,
    post: 0.06,
    rear: 0.65,
    sill: 0.08,
    header: 0.1,
    play: 0.005,
    rail: 0.06,
    swing: 70,
  },
  handle: { proud: 0.03, height: 0.025, length: 0.12, below: 0.04, inset: 0.14 },
  seat: {
    across: 0.27,
    width: 0.42,
    depth: 0.45,
    height: 0.3,
    cushion: 0.12,
    base: 0.3,
    back: 0.6,
    backThickness: 0.08,
    frontBehind: 0.15,
    rearBehind: 0.26,
  },
  cyclic: {
    ahead: 0.1,
    height: 0.6,
    reach: 0.27,
    radius: 0.014,
    grip: 0.12,
    pitch: 15,
    roll: 12,
  },
  collective: {
    beside: 0.025,
    height: 0.22,
    behind: 0.4,
    length: 0.45,
    grip: 0.13,
    radius: 0.014,
    raise: 25,
  },
  pedals: {
    ahead: 0.5,
    height: 0.25,
    apart: 0.18,
    width: 0.09,
    tall: 0.16,
    travel: 0.07,
  },
  console: { ahead: 0.4, width: 0.2, height: 0.6, depth: 0.12, base: 0.11 },
  bodyColor: "#efeee9",
  trimColor: "#8e8f8b",
  bladeColor: "#34363a",
  glassColor: "#a9c4d6",
  seatColor: "#7d7468",
  controlColor: "#26282b",
};
