import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import type { KeyboardHardwareKind } from "./KeyboardHardwareKind";
import type { KeyboardHardwareDimension } from "./KeyboardHardwareDimension";

/**
 * The band of each free dimension, by kind: none, every figure is a model's.
 */
export const KEYBOARD_HARDWARE_BANDS: Readonly<
  Record<KeyboardHardwareKind, Readonly<Partial<Record<KeyboardHardwareDimension, IAutoMovieArchetypeBand>>>>
> = {
  keyboard: {},
  laptop: {},
};
