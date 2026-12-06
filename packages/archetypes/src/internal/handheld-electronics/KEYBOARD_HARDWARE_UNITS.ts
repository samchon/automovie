import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { KeyboardHardwareDimension } from "./KeyboardHardwareDimension";

/**
 * Each dimension's unit, which its band and any model's figure for it share.
 */
export const KEYBOARD_HARDWARE_UNITS: Readonly<
  Record<KeyboardHardwareDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};
