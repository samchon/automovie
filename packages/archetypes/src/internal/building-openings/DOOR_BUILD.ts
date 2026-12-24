import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { CREATE_DOOR_MEASURES_PLATE } from "./CREATE_DOOR_MEASURES_PLATE";
import { CREATE_DOOR_MEASURES_PLATE_HEIGHT } from "./CREATE_DOOR_MEASURES_PLATE_HEIGHT";
import { CREATE_DOOR_MEASURES_PULL } from "./CREATE_DOOR_MEASURES_PULL";
import { CREATE_DOOR_MEASURES_PULL_HEIGHT } from "./CREATE_DOOR_MEASURES_PULL_HEIGHT";

/**
 * The build of a door. Frame, bolts and the deadbolt's small parts are
 * authored; the heights of plate and pull carry their sources in the constants
 * they come from.
 *
 * The `bar` is one of 20 to 25 mm, the pull's diameter seen only in a listing.
 *
 * `breaking` is the energy of a ram's blow that breaks an unreinforced softwood
 * frame, not of a kick.
 *
 * @reference US patent 11280110 B1,
 *   https://patents.google.com/patent/US11280110B1/en: the 80 J lowest impact
 *   level of the ASTM F476-14 ram test, at which it says a typical softwood door
 *   frame breaks. The standard itself was not read.
 */
export const DOOR_BUILD: AutoMovieArchetypeDoor.IBuild = {
  leafColor: "#b08a60",
  frameColor: "#d8d2c4",
  metalColor: "#8a8d91",
  boltColor: "#b08d57",
  keywayColor: "#1f1a12",
  jamb: 0.05,
  frame: 0.1,
  rest: 0.1,
  bar: 0.011,
  plate: {
    ...CREATE_DOOR_MEASURES_PLATE,
    y: CREATE_DOOR_MEASURES_PLATE_HEIGHT,
    thickness: 0.002,
  },
  pull: { ...CREATE_DOOR_MEASURES_PULL, y: CREATE_DOOR_MEASURES_PULL_HEIGHT },
  latchBolt: { throw: 0.0127, height: 0.022, thickness: 0.014, release: 0.8 },
  deadbolt: {
    throw: 0.025,
    sunk: 0.0005,
    holds: 0.2,
    diameter: 0.024,
    rose: 0.008,
    thumbturnHeight: 0.012,
    thumbturnDepth: 0.012,
    keywayWidth: 0.12,
    keywayHeight: 0.45,
    keywayDepth: 0.0006,
  },
  strike: 0.002,
  breaking: 80,
};
