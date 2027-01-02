import type { IAutoMovieDialogueSpeakerBinding } from "@automovie/interface";

/** One speaker binding and its first authored index. */
export interface IIndexedSpeakerBinding {
  readonly binding: IAutoMovieDialogueSpeakerBinding;
  readonly own: number;
}
