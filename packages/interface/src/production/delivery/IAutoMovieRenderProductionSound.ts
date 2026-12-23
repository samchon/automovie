import type { IAutoMovieLoudnessIntent } from "./IAutoMovieLoudnessIntent";
import type { IAutoMovieProductionSoundPlan } from "./IAutoMovieProductionSoundPlan";

/** Sound-plan arithmetic inputs and optional adopted mono PCM generations. */
export namespace IAutoMovieRenderProductionSound {
  /**
   * Mix semantic events, authored cue trims and supplied dialogue into fresh
   * samples with one channel for each loudspeaker of the plan.
   *
   * Buffers and plan records are read synchronously and not retained by the
   * result. A refused room response retains its dry event. Refused cue or
   * speech spans leave the other samples and carry their original findings.
   * Each dialogue line is levelled to the dialogue target as placed. The mix
   * has no master stage, so its samples may leave [−1, 1];
   * `AutoMovieFilmSound.masterProductionSound` masters it. Analysis measures the mix, not isolated
   * event energy.
   */
  export interface IProps {
    /**
     * Borrowed admitted plan. Cue source/presentation spans are
     * revalidated and mapped to half-open sample intervals; other plan
     * quantities remain typed/caller premises.
     */
    plan: IAutoMovieProductionSoundPlan;
    /**
     * Optional line-id map of nonempty finite mono PCM at the plan sample rate,
     * such as ingest's decode at that rate. Missing map or id omits speech.
     * Present samples play at unit rate from the start frame's sample tick,
     * faded at both edges, levelled to the dialogue target as the loudspeakers
     * play them and mixed into the place of the line, or equally into every
     * loudspeaker that takes the whole range, without mutating the buffer. A line with more samples than its
     * speech span holds is refused with its location.
     */
    dialogue?: ReadonlyMap<string, Float32Array<ArrayBufferLike>> | undefined;
    /**
     * Optional asset-id map of nonempty finite mono PCM at the plan sample
     * rate, for the cues and for the recordings of the events. A missing asset
     * is reported: a cue then has a stand-in of its bus, and an event the sound
     * it has without a source. The present assets of cues are
     * read at unit rate through the cue's source trim, with zero beyond the
     * supplied buffer or trim.
     */
    assets?: ReadonlyMap<string, Float32Array<ArrayBufferLike>> | undefined;
    /**
     * Optional loudness targets of the production; absent, the mix uses those
     * of EBU R 128. The mix levels dialogue to
     * them and carries them to the master stage. A negative tolerance throws.
     */
    loudness?: IAutoMovieLoudnessIntent | undefined;
  }
}
