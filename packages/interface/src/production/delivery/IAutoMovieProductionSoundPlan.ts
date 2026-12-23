import type { IAutoMovieAcousticResponseProfile } from "../scene/IAutoMovieAcousticResponseProfile";
import type { IAutoMovieProductionRoomTone } from "../scene/IAutoMovieProductionRoomTone";
import type { IAutoMovieProductionDialogueLine } from "../timeline/IAutoMovieProductionDialogueLine";
import type { IAutoMovieProductionFrameRate } from "../timeline/IAutoMovieProductionFrameRate";
import type { IAutoMovieProductionSoundCue } from "./IAutoMovieProductionSoundCue";
import type { IAutoMovieProductionSoundEvent } from "./IAutoMovieProductionSoundEvent";
import type { IAutoMovieSoundLayout } from "./IAutoMovieSoundLayout";
import type { IAutoMovieSoundPropagationProfile } from "./IAutoMovieSoundPropagationProfile";
import type { IAutoMovieSoundRoom } from "./IAutoMovieSoundRoom";

/**
 * Deterministic semantic sound input on one film clock: the dialogue, cues,
 * events and room tone a mix renders.
 *
 * `AutoMovieRenderAudio.mixFilmSound` derives it from a film's sound list.
 */
export interface IAutoMovieProductionSoundPlan {
  /** Sound-plan schema. */
  version: 1;

  /**
   * Digest of the inputs the plan was derived from: for `mixFilmSound`, the
   * film's sound list with its line and asset digests.
   */
  inputFingerprint: string;

  /** Production frame rate. */
  fps: number;

  /**
   * Exact frame rate when `fps` is fractional. An integer rate may omit it and
   * reads as `fps/1`.
   */
  frameRate?: IAutoMovieProductionFrameRate;

  /** Exact finished-film frame count. */
  totalFrames: number;

  /**
   * Sample rate of the mix in hertz, a whole number. Every recording that is
   * mixed has this rate.
   *
   * @exclusiveMinimum 0
   */
  sampleRate: number;

  /**
   * Channels of each sample frame: one for each loudspeaker of `layout`, and 2
   * without one. Another number is refused.
   *
   * @minimum 1
   */
  channels: number;

  /**
   * Where the loudspeakers stand. Omitted: a left and a right one, between which
   * a sound lies by its sideways share alone.
   */
  layout?: IAutoMovieSoundLayout;

  /** Selected direct-path propagation profile, or absent for the dry path. */
  propagationProfile?: IAutoMovieSoundPropagationProfile;

  /** Selected room-response source, or absent for the dry path. */
  acousticProfile?: IAutoMovieAcousticResponseProfile;

  /**
   * Optional attenuation of music cues around dialogue placements with adopted
   * PCM. Attack precedes each line and release follows it. Their absolute frame
   * anchors are rounded to sample ticks before interpolation. Overlaps use the
   * lowest gain. Only the part inside the film is applied. Omission preserves
   * the existing mix.
   */
  scoreDucking?: IAutoMovieProductionSoundPlan.IScoreDucking | undefined;

  /** Ordered semantic sound occurrences. */
  events: IAutoMovieProductionSoundEvent[];

  /** Ordered authored audio cue placements across the destination buses. */
  cues: IAutoMovieProductionSoundCue[];

  /** Ordered dialogue/caption placements. */
  dialogue: IAutoMovieProductionDialogueLine[];

  /** Optional room-tone beds on the ambience bus; omission adds none. */
  roomTone?: IAutoMovieProductionRoomTone[];

  /**
   * The rooms in which events, lines and cues reverberate. An event with an
   * `acousticResponse` keeps that one. Omitted: none.
   */
  rooms?: readonly IAutoMovieSoundRoom[];
}

/** Named shapes of `IAutoMovieProductionSoundPlan`. */
export namespace IAutoMovieProductionSoundPlan {
  /** The `scoreDucking` of `IAutoMovieProductionSoundPlan`. */
  export interface IScoreDucking {
    /**
     * Finite linear music gain during dialogue, in [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
    gain: number;

    /**
     * Nonnegative safe-integer film frames for the pre-dialogue ramp.
     *
     * @minimum 0
     */
    attackFrames: number;

    /**
     * Nonnegative safe-integer film frames for the post-dialogue ramp.
     *
     * @minimum 0
     */
    releaseFrames: number;
  }
}
