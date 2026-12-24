import type { handDigits } from "./handDigits";
import { posedDigit } from "./posedDigit";

/**
 * The thumb against the first two fingers, as on a piece of cloth. The degrees are authored choices.
 *
 * @todo Waits for digits that close until they touch what the declaration names. Then the thumb and
 *   the two fingers name the cloth between them, and these degrees go.
 */
export const PINCHING: handDigits.Fingers = [
  posedDigit("thumb", [20, 25, 15]),
  posedDigit("index", [45, 45, 25]),
  posedDigit("middle", [50, 50, 30]),
  posedDigit("ring", [60, 65, 40]),
  posedDigit("little", [65, 70, 45]),
];
