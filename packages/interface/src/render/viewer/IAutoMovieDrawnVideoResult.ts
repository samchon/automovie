import type { IAutoMovieCompilerFilm } from "../../compiler/IAutoMovieCompilerFilm";
import type { IAutoMovieCompilerFinding } from "../../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieProductionSoundAnalysis } from "../../production/delivery/IAutoMovieProductionSoundAnalysis";
import type { IAutoMovieRenderedProductionSound } from "../../production/delivery/IAutoMovieRenderedProductionSound";
import type { IAutoMovieProductionFrameRate } from "../../production/timeline/IAutoMovieProductionFrameRate";
import type { IAutoMovieControlRecordCamera } from "../camera/IAutoMovieControlRecordCamera";
import type { IAutoMovieDialogueLipSync } from "../capture/IAutoMovieDialogueLipSync";
import type { IAutoMovieRenderedFrameReceipt } from "../capture/IAutoMovieRenderedFrameReceipt";
import type { IAutoMovieVideoSoundTrack } from "../capture/IAutoMovieVideoSoundTrack";
import type { IAutoMovieInspectionDiagnostics } from "../inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieControlRecord } from "../scene/IAutoMovieControlRecord";
import type { IAutoMovieControlRecordFlow } from "../scene/IAutoMovieControlRecordFlow";
import type { IAutoMovieControlRecordTrack } from "../scene/IAutoMovieControlRecordTrack";

/**
 * Successful sequential beauty capture and encoding receipts. renderDrawnVideo
 * returns after the host encoder resolves, with one receipt per written frame,
 * the actual encoder arguments, and an audit when the subject supplied
 * diagnostics. Failed drawing/writing/encoding rejects without returning
 * partial success; prior files remain host-owned.
 */
export interface IAutoMovieDrawnVideoResult {
  /** Preparation and scheduling findings in edit order, once for the whole film. */
  readonly scheduleFindings?: readonly IAutoMovieCompilerFinding[];

  /** The subject's frames, in order, each with its second, file and pixel hash. */
  frames: IAutoMovieRenderedFrameReceipt[];

  /** The arguments the encoder ran with. */
  args: string[];

  /** The exact frame rate commissioned to the encoder. */
  frameRate: IAutoMovieProductionFrameRate;

  /** The sound tracks given to the encoder, in the order of the file; empty for none. */
  audio: readonly IAutoMovieVideoSoundTrack[];

  /**
   * Findings and coverage against the full output schedule, when the subject
   * supplied diagnostics.
   */
  diagnostics?: IAutoMovieInspectionDiagnostics.IAudit;

  /** The soundtrack mixed from the subject's sound list, when it declared one. */
  sound?: IAutoMovieDrawnVideoResult.ISound;

  /**
   * One row per entry of the subject's cut, in entry order, with the output
   * frames each entry is live in; absent when the subject supplied no cut.
   */
  cut?: readonly IAutoMovieCompilerFilm.ICutEntry[];

  /**
   * The control channels drawn beside the film, one per requested pass in
   * request order, with each frame file's digest; absent when none was asked.
   */
  controls?: IAutoMovieControlRecord.IChannel[];

  /**
   * The cameras of every frame in index order, present exactly when `controls`
   * is.
   */
  cameras?: IAutoMovieControlRecordCamera[];

  /** The requested tracks in request order, present when any was asked. */
  tracks?: IAutoMovieControlRecordTrack[];

  /** The forward optical flow written, present when it was asked. */
  flow?: IAutoMovieControlRecordFlow;
}

/** Companion types of the drawn video's result. */
export namespace IAutoMovieDrawnVideoResult {
  /**
   * Identity and measurements of the soundtrack the render mixed from a sound
   * list and handed to the encoder.
   */
  export interface ISound {
    /** The soundtrack WAVE file the encoder read. */
    file: string;

    /**
     * `sha256:` digest of that file's bytes.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    sha256: string;

    /**
     * Each adopted line's id with its admitted receipt's PCM digest, in list
     * order.
     */
    receipts: IAutoMovieDrawnVideoResult.IAudioReceipt[];

    /** Measurements of the mixed master before 16-bit quantization. */
    analysis: IAutoMovieProductionSoundAnalysis;

    /**
     * The loudness targets the mix applied (the production's, or EBU R 128),
     * the limiter ceiling, each line's gain and the master stage; the delivery
     * audit checks the decoded file against `loudness.intent`.
     */
    loudness: IAutoMovieRenderedProductionSound.ILoudness;

    /**
     * Each adopted line's lip-sync entry in list order; a "fail" verdict blocks
     * publication.
     */
    lipSync: IAutoMovieDialogueLipSync[];
  }

  /** One adopted line's sample digest. */
  export interface IAudioReceipt {
    /** Line id. */
    line: string;
    /**
     * `sha256:` digest of the line's samples.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    pcmDigest: string;
  }
}
