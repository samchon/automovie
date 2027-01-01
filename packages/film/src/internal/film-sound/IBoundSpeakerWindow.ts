import type { IAutoMovieDialogueSpeakerBinding } from "@automovie/interface";

/** One speaker binding clipped to a line's speech window. */
export interface IBoundSpeakerWindow {
  readonly binding: IAutoMovieDialogueSpeakerBinding;
  readonly own: number;
  readonly startFrame: number;
  readonly endFrame: number;
}
