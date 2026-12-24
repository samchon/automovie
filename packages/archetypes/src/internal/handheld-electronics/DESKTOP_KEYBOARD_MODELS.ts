import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";

/**
 * Desktop keyboards, their height at the back edge.
 *
 * @reference Apple, Magic Keyboard with Numeric Keypad specifications,
 *   https://support.apple.com/en-us/112037: `numericKeypad`.
 * @reference Apple, Magic Keyboard with Touch ID and Numeric Keypad
 *   specifications, https://support.apple.com/en-us/121953: `touchId`.
 */
export const DESKTOP_KEYBOARD_MODELS: Readonly<
  Record<
    AutoMovieArchetypeDesktopKeyboard.Model,
    Readonly<Record<"width" | "depth" | "height" | "mass", number>>
  >
> = {
  numericKeypad: {
    width: 0.4187,
    depth: 0.1149,
    height: 0.0109,
    mass: 0.39,
  },
  touchId: { width: 0.4187, depth: 0.1149, height: 0.0109, mass: 0.369 },
};
