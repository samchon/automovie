import type { IDialogueEnvelopeJaw } from "./IDialogueEnvelopeJaw";

/**
 * Settings of the envelope jaw, `dialogueEnvelopeJaw`, which opens a
 * speaker's jaw from a line's frame level when the line has no phoneme chunks.
 *
 * `floorDbfs` is −50 dBFS, the level of the quietest room-tone bed #4056
 * describes, so breath and room noise inside a line leave the jaw closed.
 * `fullDbfs` is −20 dBFS, about the RMS level of a voiced frame in a line
 * levelled near the −23 LUFS dialogue target, so ordinary speech reaches the
 * full opening. `maximumOpeningMm` is 12 mm: jaw opening in conversational
 * speech is of the order of ten millimetres. The sampler divides this cue
 * by the envelope maximum to obtain an open-vowel weight. It supplies no
 * measurement of the speaker's interincisal separation or motion limits. The
 * opening rises linearly in dB between the two levels. These are the envelope
 * jaw's chosen defaults, not values fitted to recorded speech.
 */
export const DIALOGUE_ENVELOPE_JAW: Readonly<IDialogueEnvelopeJaw> =
  {
    floorDbfs: -50,
    fullDbfs: -20,
    maximumOpeningMm: 12,
  };
