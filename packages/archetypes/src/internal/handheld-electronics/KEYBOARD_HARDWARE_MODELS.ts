import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";

/**
 * Keyboards by their height at the back edge, laptops by their closed height.
 *
 * @reference Apple, Magic Keyboard with Numeric Keypad specifications,
 *   https://support.apple.com/en-us/112037: `numericKeypad`.
 * @reference Apple, Magic Keyboard with Touch ID and Numeric Keypad
 *   specifications, https://support.apple.com/en-us/121953: `touchId`.
 * @reference Apple, 13-inch MacBook Air specifications,
 *   https://support.apple.com/en-us/122209: `air13`.
 * @reference Apple, 15-inch MacBook Air specifications,
 *   https://support.apple.com/en-us/122210: `air15`.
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
      closedHeight: 0.0113,
      mass: 1.24,
    },
    air15: {
      width: 0.3404,
      depth: 0.2376,
      closedHeight: 0.0115,
      mass: 1.51,
    },
  },
};
