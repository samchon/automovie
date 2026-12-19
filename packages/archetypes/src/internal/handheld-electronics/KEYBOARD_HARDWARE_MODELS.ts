import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { combine } from "../model-laws/combine";
import { KEYBOARD_HARDWARE_LID_THICKNESS } from "./KEYBOARD_HARDWARE_LID_THICKNESS";

/**
 * Each kind's models whole, the default first. The keyboards: 41.87 cm wide,
 * 11.49 cm deep, 1.09 cm high at the back edge, 0.39 kg
 * (https://support.apple.com/en-us/112037) and 0.369 kg with Touch ID
 * (https://support.apple.com/en-us/121953). The laptops: the 13-inch 30.41 x
 * 21.5 x 1.13 cm closed and 1.24 kg (https://support.apple.com/en-us/122209),
 * the 15-inch 34.04 x 23.76 x 1.15 cm and 1.51 kg
 * (https://support.apple.com/en-us/122210), the base the closed height less
 * the lid's.
 */
export const KEYBOARD_HARDWARE_MODELS: Readonly<{
  [K in AutoMovieArchetypeKeyboard.Kind]: Readonly<
    Record<
      AutoMovieArchetypeKeyboard.IKindModels[K],
      AutoMovieArchetypeKeyboard.Figures
    >
  >;
}> = {
  keyboard: {
    numericKeypad: {
      width: 0.4187,
      depth: 0.1149,
      height: 0.0109,
      mass: 0.39,
    },
    touchId: { width: 0.4187, depth: 0.1149, height: 0.0109, mass: 0.369 },
  },
  laptop: {
    air13: {
      width: 0.3041,
      depth: 0.215,
      height: combine([1, 0.0113], [-1, KEYBOARD_HARDWARE_LID_THICKNESS]),
      mass: 1.24,
    },
    air15: {
      width: 0.3404,
      depth: 0.2376,
      height: combine([1, 0.0115], [-1, KEYBOARD_HARDWARE_LID_THICKNESS]),
      mass: 1.51,
    },
  },
};
