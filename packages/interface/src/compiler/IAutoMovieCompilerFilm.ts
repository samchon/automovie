import type {
  AutoMovieCompilerSide,
  AutoMovieFilmFindingKind,
  IAutoMovieBuildup,
  IAutoMovieCameraError,
  IAutoMovieCameraInspection,
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocated,
  IAutoMovieConstraintError,
  IAutoMovieDeliveryCrop,
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportResource,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmEntryKey,
  IAutoMovieFilmEntrySelection,
  IAutoMovieFilmFrameClock,
  IAutoMovieFilmSequenceKey,
  IAutoMovieFilmShotKey,
  IAutoMovieFilmView,
  IAutoMovieInspectionCamera,
  IAutoMovieLoudnessMeter,
  IAutoMovieMixFilmSound,
  IAutoMovieMotionInterval,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieMotionTakeProvenance,
  IAutoMoviePictureExposure,
  IAutoMoviePinholeCamera,
  IAutoMoviePlaybackEditorialMarker,
  IAutoMoviePoseKeypoint,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieResult,
  IAutoMovieSequence,
  IAutoMovieSequenceDisplay,
  IAutoMovieSequenceRenderTransitionSpan,
  IAutoMovieShot,
  IAutoMovieShotLightingInput,
  IAutoMovieShotReader,
  IAutoMovieSoundLayout,
  IAutoMovieStagedEvent,
  IAutoMovieStagedGroup,
  IAutoMovieStagedMotion,
  IAutoMovieTransition,
  IAutoMovieVector3,
} from "..";
import type { IAutoMovieCompilerEmpty } from "./IAutoMovieCompilerEmpty";
import type { IAutoMovieCompilerFilmBreakpoint } from "./IAutoMovieCompilerFilmBreakpoint";
import type { IAutoMovieCompilerFilmClear } from "./IAutoMovieCompilerFilmClear";
import type { IAutoMovieCompilerFilmFrameSample } from "./IAutoMovieCompilerFilmFrameSample";
import type { IAutoMovieCompilerFilmHit } from "./IAutoMovieCompilerFilmHit";
import type { IAutoMovieCompilerFilmInlineShot } from "./IAutoMovieCompilerFilmInlineShot";
import type { IAutoMovieCompilerFilmOverlap } from "./IAutoMovieCompilerFilmOverlap";
import type { IAutoMovieCompilerFilmRetainedPlay } from "./IAutoMovieCompilerFilmRetainedPlay";
import type { IAutoMovieCompilerFilmStartSample } from "./IAutoMovieCompilerFilmStartSample";
import type { IAutoMovieCompilerFilmTerminal } from "./IAutoMovieCompilerFilmTerminal";
import type { IAutoMovieCompilerSampled } from "./IAutoMovieCompilerSampled";

/** Each operation requests only its dependencies from the current source. */
export interface IAutoMovieCompilerFilm {
  /**
   * Find the spans in which a body of any kind stays still outside its declared
   * holds, on the clock of its staging.
   *
   * A body is still while its mass and its loose parts move slower than a share of its
   * own size per second. The speeds are sampled at the frames of a film. Whether a still
   * span looks wrong is left to the editor.
   *
   * When at least one subject is judged alongside other failing subjects, returns a failed
   * result carrying the surviving subjects' observed spans (including `[]` when every
   * judged subject moved throughout) beside those errors. Returns `null` when the request
   * is unanswerable or no subject could be judged.
   */
  attention(
    input: IAutoMovieCompilerFilm.IAttention,
  ): IAutoMovieResult<
    readonly IAutoMovieCompilerFilm.IAttentionSpan[],
    IAutoMovieCompilerFinding,
    readonly IAutoMovieCompilerFilm.IAttentionSpan[] | null
  >;

  readonly clock: IAutoMovieFilmFrameClock;

  /**
   * Resolve staged lights at a shot-local second. A motion or a track that cannot be read
   * is an error, and every other one is still written.
   */
  lighting(
    input: IAutoMovieShotLightingInput,
  ): IAutoMovieShotLightingInput.IResult;

  /** Admit stage membership once and read each completed stage by id. */
  buildup(
    input: IAutoMovieBuildup,
  ): IAutoMovieResult<IAutoMovieBuildup.IPrepared, IAutoMovieConstraintError, null>;

  /** Classify continuity on a retained edit, including intervening cuts and source breaks. */
  boundary(
    request: IAutoMovieClassifyPlaybackBoundary.IProps,
  ): IAutoMovieClassifyPlaybackBoundary.IResult;

  /**
   * Resolve the complete gate when omitted. A window that reaches past the gate is cut
   * to it and told in the warnings. Refuse one that leaves nothing of the gate.
   */
  crop(
    crop?: IAutoMovieDeliveryCrop,
  ): IAutoMovieResult<IAutoMovieCompilerFilm.ICrop, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Recover the applied raster camera. Refuse projections a pinhole cannot represent. */
  pinhole(
    projection: IAutoMovieInspectionCamera.IProjectionIdentity,
  ): IAutoMovieResult<IAutoMoviePinholeCamera, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Project the links of a body through this view's actual shifted window. */
  keypoints(
    view: IAutoMovieFilmView,
    performer: string,
    crop?: IAutoMovieDeliveryCrop,
  ): IAutoMovieResult<IAutoMoviePoseKeypoint[], IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Grade observed coverage separately from bounds. Missing evidence remains ungraded. */
  occlusion(
    inspection: IAutoMovieCameraInspection,
  ): IAutoMovieResult<IAutoMovieCameraInspection.IOcclusion, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Retain the staged shot and its resolved source interval across edits. */
  display(
    shot: string | IAutoMovieShot | IAutoMovieFilmShotKey,
    grid?: IAutoMovieCompilerFilm.IGrid,
  ): IAutoMovieResult<IAutoMovieShotReader, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Resolve the edit clock without projecting shot picture data (body models,
   * replacements, grounds, fonts, surfaces, graphics, flames, lens, focus,
   * exposure or light sets) or preparing display surfaces.
   *
   * Preserves all lexical misses, source clamps, framed-body existence checks,
   * invalid clearance and solve findings, earlier scenes, events and marker order.
   */
  layout(
    sequence: IAutoMovieCompilerFilm.ISequence,
  ): IAutoMovieResult<IAutoMovieSequenceDisplay, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * A standalone view. A push takes its samples from the grid. Without one, a finding
   * tells it and the camera stands where it is intended.
   */
  view(
    shot: string | IAutoMovieShot | IAutoMovieFilmShotKey,
    filmSecond: number,
    grid?: IAutoMovieCompilerFilm.IGrid,
  ): IAutoMovieResult<IAutoMovieFilmView, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Prepare playback and enforce each play's event and hard-cut requirements.
   *
   * A sequence declaration is local to the call. A string selects a stored id.
   * Report failed requirements at the play that declared them.
   */
  prepare(
    sequence: IAutoMovieCompilerFilm.ISequence,
  ): IAutoMovieResult<IAutoMovieProductionReader, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Resolve played occurrences on the edit clock without projecting shot picture
   * data or performing picture computation.
   *
   * Preserves all edit diagnostics, clamps, existence checks, earlier scenes,
   * events and marker order.
   */
  schedule(
    sequence: IAutoMovieCompilerFilm.ISequence,
  ): IAutoMovieResult<IAutoMovieCompilerFilm.ISchedule, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Resolve the declared events and those of the motion per play, including both
   * blend sides, on the edit clock without projecting shot picture data.
   */
  events(
    sequence: IAutoMovieCompilerFilm.ISequence,
  ): IAutoMovieResult<readonly IAutoMovieCompilerFilm.IEvent[], IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Place event sound on the encoded clock of the retained production.
   *
   * Preserve contact participants and sample emitter, materials and listener
   * for each occurrence. Apply the sequence propagation profile when supplied.
   * Report each unplaceable sound with its original constraint finding and
   * keep independent events. Reading the event timeline alone needs no mix.
   */
  sound(
    production: IAutoMovieProductionReader,
  ): IAutoMovieMixFilmSound.IEventPreparation;

  /**
   * Create a loudness meter for a stream of interleaved samples at any rate, from
   * the loudspeakers that play its channels or from their number alone.
   */
  createLoudnessMeter(
    channels: number | readonly IAutoMovieSoundLayout.ISpeaker[],
    sampleRate: number,
  ): IAutoMovieLoudnessMeter;

  /**
   * How far the sound of a spoken line may lie from its picture, with the sign of
   * `lagMilliseconds` of `IAutoMovieMeasureLipSyncLag`.
   */
  readonly lipSyncLimits: IAutoMovieCompilerFilm.ILipSyncLimits;

  /**
   * Advance the transport. Commit only after placement succeeds.
   *
   * Hold the last placement when the preceding grid sample would move
   * playback backwards. Pass the returned next clock to advance by another
   * wall-time delta. A loop wrap starts a new interval. In once mode place
   * the exact closing limit and stop, even between grid samples.
   */
  playback(
    clock: IAutoMovieCompilerFilm.ITransport,
    elapsedWallSeconds: number,
  ): IAutoMovieResult<IAutoMovieCompilerFilm.IPlayback, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Refuse an invalid clock before reading cues. Preserve individual failures in order.
   *
   * A gain or a pan past its range is taken at the end of the range, and the warnings of
   * the cue tell it.
   */
  audioStarts(
    clock: IAutoMovieCompilerFilm.ITransport,
    cues: readonly IAutoMovieCompilerFilm.ICue[],
    assets: readonly IAutoMovieCompilerFilm.IAsset[],
  ): IAutoMovieResult<
    readonly IAutoMovieResult<IAutoMovieCompilerFilm.IStart | null, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>[],
    IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>,
    null
  >;

  /**
   * Grade a shot or a particular play at sampled frames.
   *
   * For a current sequence entry (`subject.type === "current"`), resolves the
   * edit clock and unrelated sequence entries without projecting picture data,
   * and prepares only the selected entry itself for inspection.
   */
  inspect(
    request: IAutoMovieCompilerFilm.ICheck,
  ): IAutoMovieResult<IAutoMovieCompilerFilm.IReport, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Resolve a unique active play and side.
   *
   * An interior instant has one sample, so before is read there as after and told in
   * the warnings. Refuse gaps, inactive entries and ambiguous cuts or blends without
   * an explicit selection. For a current sequence entry, resolves edit timing
   * without projecting shot picture data.
   */
  anchor(
    occurrence: IAutoMovieCompilerFilm.IPlay | IAutoMovieFilmEntrySelection,
    productionSecond: number,
    side?: IAutoMovieMotionTakeAnchor["side"],
  ): IAutoMovieResult<IAutoMovieCompilerFilm.IAnchor, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Resolve a first save from a checked occurrence without requiring parent bytes. */
  save(
    request: IAutoMovieCompilerFilm.ISave,
  ): IAutoMovieResult<IAutoMovieMotionTake, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Decode a saved take before evaluating the independently selected source.
   *
   * Check the artifact structure and version. Compare its source and
   * provenance with observed files before importing code. Only admit or
   * branch can establish that the take belongs to a prepared production.
   */
  readTake(
    artifact: Uint8Array,
  ): IAutoMovieResult<IAutoMovieMotionTake, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Verify version, anchor, events and provenance against the retained production. */
  admit(
    request: IAutoMovieCompilerFilm.ITake,
  ): IAutoMovieResult<IAutoMovieMotionTake, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /** Verify parent bytes, lineage and the full played prefix through the join. */
  branch(
    request: IAutoMovieCompilerFilm.IBranch,
  ): IAutoMovieResult<IAutoMovieMotionTake, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>;

  /**
   * Observe the animated channels of a generation, and let a writer pack each for its file.
   *
   * A channel that has no destination, no readable value or no form in the file is left
   * out and told in the warnings. It fails where the request does not fit the generation
   * or ends the capture.
   */
  captureDelivery(
    request: IAutoMovieFilmDeliveryGeneration,
    writer: IAutoMovieFilmDeliveryCapture.IWriter,
  ): IAutoMovieResult<
    IAutoMovieFilmDeliveryCapture,
    IAutoMovieCompilerLocated<IAutoMovieExportError>,
    null
  >;

  /** Admit export request parameters, captured basis/units/revision/budget, loss grants and error budgets. */
  admitDelivery(
    input: IAutoMovieCompilerFilm.IDeliveryAdmission,
  ): IAutoMovieResult<
    IAutoMovieExportReport,
    IAutoMovieExportError,
    IAutoMovieExportReport
  >;

  /**
   * Reduce sampled surface vertex streams to key moments within `tolerance` metres.
   *
   * Returns sorted kept moment indices and measured position and normal observations.
   */
  simplifySurfaceMotion(
    moments: readonly IAutoMovieCompilerFilm.ISurfaceMoment[],
    tolerance: number,
  ): IAutoMovieCompilerFilm.ISurfaceMotion;

  /**
   * Coarsest binary32-exact switch second in `(after, until]` relative to every
   * clip start in `starts`, or `null` when none exists.
   */
  placeSurfaceSwitch(
    after: number,
    until: number,
    starts: readonly number[],
  ): number | null;

  /** Prolong an export clip evaluator past its end with a held final value and zero derivative. */
  holdDeliveryClip(
    clip: IAutoMovieExportSource.IClip,
    duration: number,
  ): IAutoMovieExportSource.IClip;

  /**
   * Apportion `surfaceTolerance` into per-channel animation budgets from lever arms
   * without overriding explicit unit budgets.
   */
  shareSurfaceTolerance(
    options: Pick<IAutoMovieExportOptions, "budgets" | "surfaceTolerance">,
    levers: IAutoMovieCompilerFilm.IDeliveryLevers,
  ): readonly IAutoMovieExportOptions.IBudget[];
}

export declare namespace IAutoMovieCompilerFilm {
  /** One body and seconds of the film. */
  export interface ISpan {
    /** Id of the body. */
    readonly subject: string;
    /** Film seconds. */
    readonly start: number;
    /** Film seconds, at or after the start. */
    readonly end: number;
  }

  /** A compiled motion with the bodies to judge. */
  export interface IAttention {
    readonly motion: IAutoMovieStagedMotion;
    readonly subjects: readonly string[];
    /** Film seconds to judge. Nothing in one shorter than `shortest` can be judged. */
    readonly interval: IAutoMovieMotionInterval;
    /** Intentional holds in the same film seconds. */
    readonly holds?: readonly IAutoMovieCompilerFilm.ISpan[];

    /** Seconds of the shortest still span to report, above zero. Omitted, 1.5. */
    readonly shortest?: number;

    /**
     * Speed in shares of the body's own size per second, above zero, at and
     * below which the body is still. Omitted, 24 / 1080: a body that fills a
     * picture of 1080 lines then moves by one line per frame at 24 frames per
     * second.
     */
    readonly relativeSpeed?: number;
  }

  /** A still span of one body, which blocks nothing. */
  export interface IAttentionSpan extends IAutoMovieCompilerFilm.ISpan {
    /** World position in metres for the inspection marker. */
    readonly point: Readonly<IAutoMovieVector3>;
    /** Observed seconds. */
    readonly duration: number;
    /** Minimum duration in seconds for reporting this pose. */
    readonly limit: number;
  }

  /** The accepted offsets of a spoken line from its picture. */
  export interface ILipSyncLimits {
    /**
     * Milliseconds of a sound that comes before its picture.
     *
     * @maximum 0
     */
    readonly leadMilliseconds: number;
    /**
     * Milliseconds of a sound that comes after its picture.
     *
     * @minimum 0
     */
    readonly lagMilliseconds: number;
  }

  /** A validated delivery window in normalized top-left coordinates. */
  export interface ICrop {
    readonly crop: IAutoMovieDeliveryCrop;
    /** True only when the window covers the entire original gate. */
    readonly whole: boolean;
  }

  /** A reader keeps the retained edit. A string or key resolves the current edit. */
  export type ISequence =
    | string
    | IAutoMovieSequence
    | IAutoMovieFilmSequenceKey
    | IAutoMovieProductionReader;

  /** The reader retains the exact production even after editing a same-named sequence. */
  export type IPlay = IAutoMovieFilmEntryKey | IAutoMovieCompilerFilmRetainedPlay;

  export interface IGrid {
    readonly rate: IAutoMovieProductionFrameRate;
    /** First sample on the request's clock, in seconds. */
    readonly origin: number;
  }

  export interface ITransport {
    readonly clock: "film" | "production";
    /** Transport seconds in the selected domain, including the review end. */
    readonly interval: readonly [start: number, end: number];
    /** Continuous cursor in interval seconds, including time between grid samples. */
    readonly second: number;
    /**
     * Last placement in the current interval, between its start and second.
     *
     * Omit on entry or seek to start at the cursor itself. On a gridded
     * tick retain the selected placement here even while the cursor advances.
     */
    readonly placed?: number;
    /** Null requests continuous evaluation. Otherwise hold on this grid. */
    readonly grid: IAutoMovieCompilerFilm.IGrid | null;
    /**
     * Transport seconds per wall second.
     *
     * @exclusiveMinimum 0
     */
    readonly rate: number;
    readonly mode: "once" | "loop";
    readonly playing: boolean;
  }

  export interface IPlayback {
    readonly next: IAutoMovieCompilerFilm.ITransport;
    /** Actual placement time after grid selection or the exact closing limit. */
    readonly second: number;
    /** Whether a looping clock wrapped past its interval end during this step. */
    readonly wrapped: boolean;
    /**
     * Omission selects the ordinary sample at this instant.
     *
     * Use a limit only for boundary presentation. At the exclusive end
     * of a production only the left limit exists.
     */
    readonly side?: AutoMovieCompilerSide;
  }

  export interface ICue {
    readonly id: string;
    readonly asset: string;
    readonly digest: string;
    readonly clock: IAutoMovieCompilerFilm.ITransport["clock"];
    /** Start and duration in transport seconds. */
    readonly start: number;
    /** Null requests the remaining source after the offset. */
    readonly duration: number | null;
    /** Source offset in seconds. */
    readonly offset: number;
    /**
     * Source seconds per transport second.
     *
     * @exclusiveMinimum 0
     */
    readonly rate: number;
    /** Linear gain, zero or more. */
    readonly gain: number;
    /**
     * Equal-power pan.
     *
     * @minimum -1
     * @maximum 1
     */
    readonly pan: number;
  }

  export interface IAsset {
    readonly asset: string;
    readonly digest: string;
    /** Decoded source seconds. */
    readonly duration: number;
  }

  /** An ended cue returns null. Missing or mismatched assets refuse only their cues. */
  export interface IStart extends Pick<
    IAutoMovieCompilerFilm.ICue,
    "id" | "asset" | "digest" | "gain" | "pan"
  > {
    /** Wall seconds until the start. */
    readonly delay: number;
    /** Offset and remaining duration in source seconds. */
    readonly offset: number;
    readonly duration: number;
    /** Source seconds per wall second. */
    readonly playbackRate: number;
  }

  export interface ISchedule {
    readonly rate: IAutoMovieProductionFrameRate;
    /** One row per entry in edit order, including gaps and repeated shots. */
    readonly deliveredCut: readonly IAutoMovieCompilerFilm.ICutEntry[];
    /** Ordered transition spans on the output clock. */
    readonly transitionSpans: readonly IAutoMovieSequenceRenderTransitionSpan[];
    /** One record per retained marker play, including repeated occurrences. */
    readonly editorialMarkers: readonly IAutoMoviePlaybackEditorialMarker[];
    /** Encoded frames only, in presentation order. */
    readonly frames: readonly IAutoMovieCompilerFilm.IFrame[];
    /** Exact production end for presenting the closing limit. */
    readonly terminal: number;
    /**
     * Contiguous half-open frame spans (`[startFrame, endFrame)`) tiling
     * `[0, frames.length)` with each span's tracked content identity and
     * production-relative external asset paths.
     *
     * Absent or any span with `complete: false` requires broad invalidation
     * for those frames.
     */
    readonly frameDependencies?: readonly IAutoMovieCompilerFilm.IFrameDependency[];
  }

  /** Tracked content identity and disk asset dependencies for a contiguous frame span. */
  export interface IFrameDependency {
    /**
     * Inclusive first encoded frame index.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly startFrame: number;
    /**
     * Exclusive end encoded frame index (`endFrame > startFrame`).
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly endFrame: number;
    /**
     * True only when every active play, transition, overlay layer, practical
     * screen target, compiled scene dependency, clock mapping, and renderer
     * hook for this span is accounted for by `identity` and `files`. False
     * requires broad invalidation.
     */
    readonly complete: boolean;
    /**
     * Deterministic SHA-256 content digest across fresh processes covering the
     * span's clock geometry, Compiler-tracked dependency digests for active
     * entries and screen-referenced shots, and active sound-event metadata, or
     * `null` when `complete` is false.
     */
    readonly identity: string | null;
    /**
     * Sorted, deduplicated production-relative forward-slash asset file paths
     * read on disk for this span. Empty when `complete` is false or when the
     * span reads no external files.
     */
    readonly files: readonly string[];
  }

  /** Assign frames by the central span even when another picture dominates. */
  export type ICutEntry = IAutoMovieSequenceDisplay.IEntry & {
    /**
     * Half-open encoded frame range on the schedule grid.
     *
     * The ranges tile the output. Equal endpoints retain an entry that
     * contains no frame opening. Handles never extend ownership.
     */
    readonly liveFrames: readonly [number, number];
  };

  export interface IFrame {
    /**
     * Encoded frame index at the schedule rate.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly index: number;
    readonly productionSecond: number;
    /** Central play and dominant picture entry ids. Both are null in a gap. */
    readonly live: string | null;
    /** Resolve a tie in favor of the live entry. */
    readonly shown: string | null;
    /** Present exactly when two plays overlap. */
    readonly transition: IAutoMovieCompilerFilm.ITransition | null;
    /** One gap or play, or all active entries and clips from the bottom to the top. */
    readonly entries: readonly [string, ...string[]];
    /**
     * Weight of each entry in the finished picture, in the order of `entries`, as
     * `IAutoMovieFilmStack.IShare.weight` states. Present when more than two plays
     * overlap or a layer has an active clip.
     */
    readonly weights?: readonly number[];
    /** Source times per play. Empty for a gap. */
    readonly sources: readonly IAutoMovieCompilerFilm.ISource[];
  }

  /** Position of an encoded frame inside a transition. */
  export interface ITransition {
    readonly kind: IAutoMovieTransition["kind"];
    /**
     * Elapsed fraction of the overlap, independent of the picture weights.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    readonly progress: number;
  }

  export interface ISource {
    readonly entryId: string;
    readonly shotId: string;
    readonly shotSecond: number;
    readonly filmSecond: number;
  }

  export interface IEvent extends IAutoMovieCompilerFilm.ISource {
    readonly id: string;
    readonly productionSecond: number;
    /** Null for a subframe occurrence outside the encoded frame range. */
    readonly frame: number | null;
    /** The event of the motion behind it. Null or absent for any other. */
    readonly staged?: IAutoMovieStagedEvent | null;
    /** The group of the staging that begins or ends. Null or absent for any other. */
    readonly act?: IAutoMovieStagedGroup | null;
  }

  export interface ICheck {
    readonly check: "framing" | "visibility" | "clearance" | "focus" | "exposure" | "accuracy";
    /** A standalone shot uses film seconds. A play selects one entry on the edit clock. */
    readonly subject:
      | IAutoMovieFilmShotKey
      | IAutoMovieCompilerFilmInlineShot
      | IAutoMovieCompilerFilm.IPlay;
    /**
     * What is inspected. For `exposure`, the semantic id of the mask, such as
     * `node:hero`.
     */
    readonly target: string;
    /**
     * Read by `exposure` only: what the author accepts, and what was measured in
     * the drawn frames. Without a limit, or at a second without a picture, the
     * check stays undecided.
     */
    readonly exposure?: {
      readonly limits: IAutoMoviePictureExposure.ILimits;
      readonly frames: readonly IAutoMovieCompilerFilm.IExposedFrame[];
    };
    /**
     * Read by `accuracy` only: whether the error that the staging lets count as met, such as a foot
     * a little over its ground, could be seen where the target is nearest to the camera. One staging
     * may pass in a wide shot and fail in a close one. Without it the check stays undecided.
     */
    readonly accuracy?: {
      /**
       * Lines of the picture.
       *
       * @exclusiveMinimum 0
       */
      readonly height: number;
      /**
       * Greatest error that may show, in pixels. From one half on it can change a pixel.
       *
       * @exclusiveMinimum 0
       */
      readonly pixels: number;
    };
    /** Film seconds for an unedited shot, production seconds for a play. */
    readonly interval: readonly [start: number, end: number];
    /**
     * The frames to judge, on the subject's clock with the phase of the selected play.
     * Null takes those of the edit, or 24 a second for a shot alone.
     */
    readonly grid: IAutoMovieCompilerFilm.IGrid | null;
    /** Scoped visibility exceptions use the same clock as the half-open interval. */
    readonly occlusions?: readonly IAutoMovieCompilerFilm.IOcclusion[];
    /** Separately include the exact closing pose, without adding an encoded frame. */
    readonly terminal?: boolean;
    /** Optional planar mirror reflection geometry checked for reflected visibility/framing. */
    readonly mirror?: IAutoMovieCompilerFilm.IMirror;
  }

  /** Planar mirror surface frame and extent used by reflected camera inspection checks. */
  export interface IMirror {
    /** World-space mirror center, metres. */
    readonly center: IAutoMovieVector3;
    /** Unit outward mirror normal in world space. */
    readonly normal: IAutoMovieVector3;
    /** Unit horizontal right axis on the mirror plane in world space. */
    readonly right: IAutoMovieVector3;
    /** Unit vertical up axis on the mirror plane in world space. */
    readonly up: IAutoMovieVector3;
    /**
     * Mirror width along {@link right}, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;
    /**
     * Mirror height along {@link up}, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;
    /** Optional surface identifier naming the mirror surface in diagnostics. */
    readonly surfaceId?: string;
  }

  /** The subjects of one drawn frame, as `AutoMovieFilmExposure.measure` gives them. */
  export interface IExposedFrame {
    /** Same clock as the inspected interval, within a microsecond of the sample. */
    readonly second: number;
    readonly subjects: readonly IAutoMoviePictureExposure[];
  }

  export interface IOcclusion {
    readonly blocker: string;
    /** Same clock as the inspected interval. */
    readonly interval: readonly [start: number, end: number];
    readonly reason: string;
  }

  export interface IReport {
    readonly request: IAutoMovieCompilerFilm.ICheck;
    readonly verdict: IAutoMovieCompilerSampled | IAutoMovieCompilerEmpty;
    /**
     * Intersect play frames with actual encoded indices.
     *
     * Retain a required off-grid start even if the span has no encoded frame.
     */
    readonly samples: readonly IAutoMovieCompilerFilm.ISample[];
    readonly findings: readonly (
      | IAutoMovieCompilerLocated<IAutoMovieCameraError>
      | IAutoMovieCompilerFinding
    )[];
  }

  export interface ISample {
    readonly filmSecond: number;
    readonly productionSecond: number | null;
    readonly origin:
      | IAutoMovieCompilerFilmFrameSample
      | IAutoMovieCompilerFilmStartSample
      | IAutoMovieCompilerFilmBreakpoint
      | IAutoMovieCompilerFilmTerminal;
    readonly result: "passed" | "violated" | "excepted" | "undecided";
    readonly blocker: string | null;
    readonly sweep: IAutoMovieCompilerFilm.ISweep | null;
    /** The figures an `exposure` check decided on. */
    readonly exposure?: IAutoMoviePictureExposure;
    /**
     * The share of the points of the target that lie inside the picture, from 0 to 1,
     * in a `framing` check. What hides them is not counted.
     */
    readonly framed?: number;
  }

  /** What a ball meets first on a straight way. The origin counts even for zero travel. */
  export type ISweep =
    | IAutoMovieCompilerFilmClear
    | IAutoMovieCompilerFilmOverlap
    | IAutoMovieCompilerFilmHit;

  export interface IAnchor extends IAutoMovieCompilerFilm.ISource {
    /** Preserve the version 1 entry index and shot-local sourceSeconds on disk. */
    readonly saved: IAutoMovieMotionTakeAnchor;
  }

  /** The host supplies these expectations independently of any saved bytes. */
  export interface IIdentity {
    readonly production: IAutoMovieProductionReader;
    readonly productionId: string;
    readonly take: string;
    readonly source: IAutoMovieMotionTake["source"];
    readonly provenance: IAutoMovieMotionTakeProvenance;
  }

  export interface ISave extends IAutoMovieCompilerFilm.IIdentity {
    readonly anchor: IAutoMovieCompilerFilm.IAnchor;
  }

  export interface ITake extends IAutoMovieCompilerFilm.IIdentity {
    readonly artifact: Uint8Array;
    readonly file: IAutoMovieMotionTakeProvenance.IFile;
  }

  export interface IBranch extends IAutoMovieCompilerFilm.IIdentity {
    readonly parent: IAutoMovieCompilerFilm.ITake;
    readonly join: IAutoMovieCompilerFilm.IAnchor;
    /** Omit to create a new branch with this identity. */
    readonly saved?: Uint8Array;
  }

  /** Compiler-owned delivery admission input without serializing output bytes. */
  export interface IDeliveryAdmission {
    readonly request: IAutoMovieExportRequest;
    readonly capture: {
      readonly revision: string;
      readonly basis: IAutoMovieExportSource.IGeneration["basis"];
      readonly metersPerUnit: number;
      readonly captureBytes: number;
      readonly production: IAutoMovieExportSource.IProduction | null;
    } | null;
    readonly resources: readonly IAutoMovieExportResource[];
    readonly outcomes: readonly IAutoMovieExportOutcome[];
    readonly localTracks?: boolean;
  }

  /** One sampled surface vertex and optional normal stream at a local clip second. */
  export interface ISurfaceMoment {
    /** Sample instant in clip seconds. */
    readonly time: number;

    /** Vertex XYZ positions in metres. */
    readonly positions: ArrayLike<number>;

    /** Unit vertex XYZ normals, or `null` when absent. */
    readonly normals: ArrayLike<number> | null;
  }

  /** Kept key indices and measured residuals from surface motion key reduction. */
  export interface ISurfaceMotion {
    /** Sorted zero-based indices into the input moments. */
    readonly kept: readonly number[];

    /** Measured position and normal deviations across omitted moments. */
    readonly evidence: readonly IAutoMovieExportObservation[];
  }

  /** Maximum surface displacement per unit channel change, metres per channel unit. */
  export interface IDeliveryLevers {
    /** Metres per metre of translation. */
    readonly translation: number;

    /** Metres per radian of rotation. */
    readonly rotation: number;

    /** Metres per unit of scale. */
    readonly scale: number;

    /** Metres per unit of morph weight. */
    readonly weights: number;
  }
}
