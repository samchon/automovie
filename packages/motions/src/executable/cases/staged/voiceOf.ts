import type { IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import type { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";

/**
 * One end that plays an instrument, by the seconds of the passage at which it touches each place and
 * those for which it stays.
 */
export function voiceOf(id: string, end: IAutoMovieFrameReference, notes: readonly voiceOf.INote[], { hold = voiceOf.TIP, clear = 0.012 }: voiceOf.IHow = {}): AutoMovieMotionHandling.IPlay.IVoice {
  // Contact.press still requires the preceding release, even for an exact start.
  const [first, ...others] = notes.map(([on, start, lasts]) => ({ on, when: at("@Contact/begin", start), lasts }));
  return { id, end, sites: [first!, ...others], hold, force: null, clear };
}
export namespace voiceOf {
  /** What is touched, and the seconds at which that begins and for which it lasts. */
  export type INote = readonly [on: IAutoMovieFrameReference, start: number, lasts: number];

  /** What the end holds there, and how far it stands off before and after. */
  export interface IHow {
    readonly hold?: IAutoMovieDirections;
    readonly clear?: number;
  }

  /** A pad may stand on its place at any angle. */
  export const TIP: IAutoMovieDirections = OPEN_TURNS;

  /** A pad may also be anywhere along the `+X` of a string. */
  export const STRING: IAutoMovieDirections = { ...TIP, x: OPEN };
}
