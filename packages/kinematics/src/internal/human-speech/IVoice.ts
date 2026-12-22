import type { AutoMovieViseme } from "@automovie/interface";

/** What a performer's lines ask of the mouth at one instant. */
export interface IVoice {
  /** The weight of each spoken viseme, as far as it is articulated; never `sil`. */
  readonly visemes: ReadonlyMap<AutoMovieViseme, number>;

  /** How far a sound is spoken at all, in `[0, 1]`. */
  readonly share: number;

  /** How far the jaw opens in the visemes, against conversation level. */
  readonly effort: number;
}
