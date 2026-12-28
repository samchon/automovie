import type {
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

/** What measuring the lip-sync of adopted dialogue reads. */
export interface IMeasureDialogueLipSyncProps {
  /** The adopted lines with their receipts and samples at the clock's rate. */
  readonly lines: readonly IAutoMovieMixFilmSound.ILine[];

  /** The film's speaker-to-actor bindings. */
  readonly speakers: readonly IAutoMovieDialogueSpeakerBinding[];

  /** The film clock and its frame count. */
  readonly plan: Pick<
    IAutoMovieProductionSoundPlan,
    "fps" | "frameRate" | "sampleRate" | "totalFrames"
  >;

  /**
   * How far the actor of each binding stood in its open sound at each output frame, by
   * frame index, as `IAutoMovieDrawnPass.voices`.
   */
  readonly drawn: readonly (readonly (number | null)[] | undefined)[];
}
