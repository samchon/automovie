import type { IAutoMovieLoudnessIntent } from "../production/IAutoMovieLoudnessIntent";

/** Timing and content evidence from decoding one hashed delivery artifact. */
export namespace IAutoMovieDeliveryContentAudit {
  /**
   * Seconds per tick for timestamps, or frames per second for a frame rate.
   * Both terms are positive safe integers.
   */
  export type Ratio = readonly [numerator: number, denominator: number];

  /** A signed, safe integer tick count in the source clock. */
  export interface ITimestamp {
    /** Whole ticks since the stream's zero, as the decoder reports them. */
    ticks: number;
    /** Seconds per tick of the stream's own clock. */
    timeBase: Ratio;
  }

  /** The selected primary stream under inspection. */
  export type Media = "video" | "audio";

  /** Video luminance, repeated image content, or quiet decoded audio. */
  export type Detector = "black" | "frozen" | "silence";

  /**
   * A measured detector interval. A null end extends to the verified decoded
   * stream end.
   */
  export interface IObservation {
    /** The detector that reported the interval. */
    detector: Detector;
    /** The first decoded frame or sample inside the interval. */
    start: ITimestamp;
    /**
     * The first frame or sample after it, or null when it runs to the stream
     * end.
     */
    end: ITimestamp | null;
  }

  /**
   * An explicitly authored half-open film interval that allows a detector
   * condition.
   */
  export interface IAllowance {
    /** The condition the author allows. */
    detector: Detector;
    /** Inclusive film time where the allowance begins. */
    start: ITimestamp;
    /** Exclusive film time where it ends, no later than the film's end. */
    end: ITimestamp;
  }

  /**
   * Effective settings used to measure content. Pixel values, mean differences
   * and amplitude are ratios in [0, 1].
   */
  export interface IThresholds {
    /**
     * Shortest reported black interval, the share of the picture that must be
     * dark and the darkness level.
     */
    black: IThresholdsBlack;
    /**
     * Shortest reported freeze and the largest mean picture change still
     * counted as unchanged.
     */
    frozen: IThresholdsFrozen;
    /**
     * Shortest reported silence and the loudest amplitude still counted as
     * quiet on every channel.
     */
    silence: IThresholdsSilence;
  }

  /** The silence object of {@link IThresholds}. */
  export interface IThresholdsSilence {
    /** The shortest silence reported. */
    minimumDuration: ITimestamp;

    /**
     * The loudest amplitude, in [0, 1], still counted as quiet on every
     * channel.
     */
    maximumAmplitude: number;
  }

  /** The frozen object of {@link IThresholds}. */
  export interface IThresholdsFrozen {
    /** The shortest freeze reported. */
    minimumDuration: ITimestamp;

    /** The largest mean picture change, in [0, 1], still counted as unchanged. */
    maximumMeanDifference: number;
  }

  /** The black object of {@link IThresholds}. */
  export interface IThresholdsBlack {
    /** The shortest black interval reported. */
    minimumDuration: ITimestamp;

    /** The share of the picture, in [0, 1], that must be dark. */
    minimumPictureRatio: number;

    /** The darkness level, in [0, 1]: a pixel at or below it counts as dark. */
    maximumPixelThreshold: number;
  }

  /**
   * Evidence from the host for the chosen stream. Continuity must be
   * established from the full decoded presentation grid or sample coverage. A
   * stream with incomplete evidence records the reason instead of supplying
   * inferred ends.
   */
  export type Stream =
    | IAutoMovieDeliveryContentAudit.IMissingStream
    | IAutoMovieDeliveryContentAudit.IUncoveredStream
    | IAutoMovieDeliveryContentAudit.IDecodedStream;

  /**
   * SHA-256 of the exact encoded file handed to the decoder and its identifying
   * filename.
   */
  export interface ISource {
    /** The decoded file's name, relative to the delivery folder. */
    file: string;
    /** Lowercase hexadecimal SHA-256 of the file's bytes. */
    sha256: string;
  }

  /**
   * Authored delivery obligations carried with the subject to the production
   * host.
   */
  export interface IIntent {
    /**
     * The selected production-root-relative soundtrack and its coverage
     * obligation.
     */
    audio?: IIntentAudio;
    /** Explicitly approved black, frozen and silent ranges. */
    allowances?: readonly IAllowance[];
    /** Detector settings, when the production supplies its own policy. */
    thresholds?: IThresholds;
    /**
     * Loudness targets of the soundtrack. The render mixes a sound list to
     * them, or to EBU R 128 without them, and the delivery audit checks the
     * decoded delivered audio against the targets the mix applied, or against
     * these when the production supplies its own soundtrack.
     */
    loudness?: IAutoMovieLoudnessIntent;
  }

  /** The audio object of {@link IIntent}. */
  export interface IIntentAudio {
    /**
     * The soundtrack's path relative to the production root, or null when none
     * is selected.
     */
    path: string | null;

    /** Whether the delivery must carry sound. */
    required: boolean;
  }

  /** The complete evidence and commissioned presentation for a single audit. */
  export interface IProps {
    /** The exact file the streams were decoded from. */
    source: ISource;
    /**
     * The commissioned clock and approval policy: frame count and rate, whether
     * sound is required, whether drawn intervals need an allowance, and the
     * authored allowances.
     */
    expected: IPropsExpected;
    /**
     * The detector settings both the delivery and the reference were measured
     * with.
     */
    thresholds: IThresholds;
    /** Decoded evidence of the delivered file's primary video and audio streams. */
    streams: Readonly<Record<Media, Stream>>;
    /**
     * The encoder's own inputs measured by the same detectors and thresholds:
     * the drawn frame sequence and the padded soundtrack. An interval they also
     * show was drawn rather than introduced by encoding. A medium without
     * complete reference evidence leaves its unallowed intervals unclassified.
     */
    reference?: Readonly<Partial<Record<Media, Stream>>>;
  }

  /** The expected object of {@link IProps}. */
  export interface IPropsExpected {
    /** The commissioned number of frames. */
    frameCount: number;

    /** The commissioned frame rate, frames per second. */
    frameRate: Ratio;

    /** Whether the delivery must carry sound. */
    audioRequired: boolean;

    /**
     * Whether an interval the drawn source also shows still needs an authored
     * allowance before delivery. Defaults to true; a production without
     * declared delivery intent passes false.
     */
    contentRequired?: boolean;

    /** The authored allowances for black, frozen and silent intervals. */
    allowances?: readonly IAllowance[];

    /**
     * Loudness targets the decoded audio must meet; absent, loudness and true
     * peak are reported with the stream but not checked. A decoded audio stream
     * without a `loudness` measurement then blocks.
     */
    loudness?: Pick<
      IAutoMovieLoudnessIntent,
      "integratedLufs" | "toleranceLu" | "maximumTruePeakDbtp"
    >;
  }

  /**
   * How a measured interval relates to authorship: inside an authored
   * allowance, also present in the drawn source, introduced by encoding, or
   * without reference evidence to tell.
   */
  export type Outcome = "intentional" | "drawn" | "unexpected" | "unclassified";

  /**
   * A measured interval reconciled with authorship, or a failure to establish
   * stream coverage.
   */
  export type Finding =
    | IAutoMovieDeliveryContentAudit.IContentFinding
    | IAutoMovieDeliveryContentAudit.IStreamFinding
    | IAutoMovieDeliveryContentAudit.ILoudnessFinding
    | IAutoMovieDeliveryContentAudit.ITruePeakFinding;

  /**
   * Audit decision with the original evidence, effective thresholds and all
   * findings retained.
   */
  export interface IResult {
    /** The audited file, as supplied. */
    source: ISource;
    /** The commissioned clock and approval policy, as supplied. */
    expected: IProps["expected"];
    /** The detector settings the evidence was measured with. */
    thresholds: IThresholds;
    /** The delivered file's decoded evidence, as supplied. */
    streams: IProps["streams"];
    /** The reference measurement of the encoder's input, when supplied. */
    reference?: IProps["reference"];
    /** Every coverage and content finding, in stream and time order. */
    findings: Finding[];
    /** Whether no finding blocks delivery. */
    passed: boolean;
  }

  /** The file has no stream of the medium. */
  export interface IMissingStream {
    /** The stream gave no evidence. */
    success: false;

    /** Discriminator: no such stream. */
    type: "missing";
  }

  /** The stream exists, but its coverage could not be established. */
  export interface IUncoveredStream {
    /** The stream gave no complete evidence. */
    success: false;

    /** Discriminator: coverage not established. */
    type: "uncovered";

    /** Why coverage could not be established. */
    reason: string;
  }

  /** The stream decoded in full, with its detectors' observations. */
  export interface IDecodedStream {
    /** The stream's coverage was established. */
    success: true;

    /** The stream's index in the file. */
    index: number;

    /** The first decoded frame or sample. */
    start: ITimestamp;

    /** The end of the last decoded frame or sample. */
    end: ITimestamp;

    /**
     * Whether the decoded presentation grid or sample coverage has no gap from
     * `start` to `end`.
     */
    continuous: boolean;
    /** Decoded audio sample rate in Hz. Required for audio. */
    sampleRate?: number;
    /**
     * Decoded audio samples after the end the container presents, all within
     * the final codec frame. They are excluded from `end` and from the
     * observations.
     */
    trailingPadding?: number;
    /**
     * Audio only: BS.1770-5 integrated loudness in LUFS and true peak in dBTP
     * of the presented decoded samples, measured by engine's
     * `createLoudnessMeter`; each is null when the samples have none. Absent
     * when the host did not measure it.
     */
    loudness?: IAutoMovieDeliveryContentAudit.IDecodedLoudness;

    /** Every interval the detectors reported, in time order. */
    observations: readonly IObservation[];
  }

  /** The loudness measurement of a decoded audio stream. */
  export interface IDecodedLoudness {
    /**
     * BS.1770-5 integrated loudness, LUFS, or null when no block passed the
     * absolute gate.
     */
    integratedLufs: number | null;

    /** True peak, dBTP, or null when the stream has no samples. */
    truePeakDbtp: number | null;
  }

  /** A detector interval reconciled with authorship. */
  export interface IContentFinding {
    /** Discriminator: a content finding. */
    kind: "content";

    /** How the interval relates to authorship. */
    outcome: Outcome;

    /** Whether the finding blocks delivery. */
    blocking: boolean;

    /** The medium the interval was measured in. */
    media: Media;

    /** The index of the stream in the file. */
    streamIndex: number;

    /** The detector that reported the interval. */
    detector: Detector;

    /** The interval's first frame or sample. */
    start: ITimestamp;

    /** The first frame or sample after the interval. */
    end: ITimestamp;
    /**
     * Delivery frame containing the start of a video finding. Audio uses its
     * own clock.
     */
    firstOutputFrame?: number;
  }

  /** A failure to establish a stream's presence, coverage or timing. */
  export interface IStreamFinding {
    /**
     * What failed: a commissioned stream is missing, its coverage is not
     * established, its decoded span does not cover the commissioned
     * presentation, or an observation is malformed.
     */
    kind:
      | "missing-stream"
      | "uncovered"
      | "timing-mismatch"
      | "invalid-observation";

    /** Whether the finding blocks delivery. */
    blocking: boolean;

    /** The medium of the stream. */
    media: Media;

    /** The index of the stream in the file, when one was found. */
    streamIndex?: number;

    /** What failed, for the report. */
    reason: string;
  }

  /** The delivered audio's integrated loudness failed its target. */
  export interface ILoudnessFinding {
    /** Integrated loudness outside the tolerance, or not measured. */
    kind: "loudness";

    /** A loudness finding always blocks delivery. */
    blocking: true;

    /** Loudness is measured in the audio. */
    media: "audio";

    /** The index of the audio stream in the file. */
    streamIndex: number;
    /**
     * Measured LUFS, or null when no block passed the absolute gate or nothing
     * was measured.
     */
    measuredLufs: number | null;

    /** The target integrated loudness, LUFS. */
    targetLufs: number;

    /** The tolerance either side of the target, LU. */
    toleranceLu: number;

    /** What failed, for the report. */
    reason: string;
  }

  /** The delivered audio's true peak exceeds its maximum. */
  export interface ITruePeakFinding {
    /** True peak over the maximum. */
    kind: "true-peak";

    /** A true-peak finding always blocks delivery. */
    blocking: true;

    /** True peak is measured in the audio. */
    media: "audio";

    /** The index of the audio stream in the file. */
    streamIndex: number;

    /** The measured true peak, dBTP. */
    measuredDbtp: number;

    /** The largest true peak allowed, dBTP. */
    maximumDbtp: number;

    /** What failed, for the report. */
    reason: string;
  }
}
