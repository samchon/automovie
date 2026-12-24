import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { CREATE_DOOR_MEASURES_BREAKING } from "./CREATE_DOOR_MEASURES_BREAKING";
import { CREATE_DOOR_MEASURES_PLATE } from "./CREATE_DOOR_MEASURES_PLATE";
import { CREATE_DOOR_MEASURES_PLATE_HEIGHT } from "./CREATE_DOOR_MEASURES_PLATE_HEIGHT";
import { CREATE_DOOR_MEASURES_PULL } from "./CREATE_DOOR_MEASURES_PULL";
import { CREATE_DOOR_MEASURES_PULL_HEIGHT } from "./CREATE_DOOR_MEASURES_PULL_HEIGHT";
import { DOOR_BAR } from "./DOOR_BAR";

/**
 * The build of a door. Frame, bolts and the deadbolt's small parts are
 * authored; the heights of plate and pull and the breaking energy carry their
 * sources in the constants they come from.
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
  bar: DOOR_BAR,
  plate: {
    ...CREATE_DOOR_MEASURES_PLATE,
    y: CREATE_DOOR_MEASURES_PLATE_HEIGHT,
    thickness: 0.002,
  },
  pull: { ...CREATE_DOOR_MEASURES_PULL, y: CREATE_DOOR_MEASURES_PULL_HEIGHT },
  latchBolt: { throw: 0.0127, height: 0.022, thickness: 0.014, release: 0.8 },
  deadbolt: {
    throw: 0.025,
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
  breaking: CREATE_DOOR_MEASURES_BREAKING,
};
