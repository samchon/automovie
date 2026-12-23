import { DIALOGUE_ENVELOPE_JAW } from "./DIALOGUE_ENVELOPE_JAW";
import { dialogueActivity } from "./dialogueActivity";

/**
 * Jaw opening in millimetres for each frame of a line without phonemes.
 *
 * @todo The mouth track carries a jaw in millimetres. Once a speaker binds the
 * activity to the channels of its own body, `dialogueActivity` is published in
 * place of this function and the opening of a human adult goes.
 */
export function dialogueEnvelopeJaws(levels: ArrayLike<number>): number[] {
  return dialogueActivity(levels).map((activity): number => activity * DIALOGUE_ENVELOPE_JAW.maximumOpeningMm);
}
