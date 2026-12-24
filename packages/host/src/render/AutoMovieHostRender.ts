import type {
  IAutoMovieAssertProductionVideoProfileProps,
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieAuditEncodedPresentationProbe,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSubject,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDeliveryDecodeError,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawCall,
  IAutoMovieDrawDepthCall,
  IAutoMovieDrawDepthResult,
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionViewError,
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionProfileFinding,
  IAutoMovieProductionVideoProfile,
  IAutoMovieRenderSpec,
  IAutoMovieResolveProductionVideoProfileProps,
  IAutoMovieResult,
  IAutoMovieTrackSeed,
  IAutoMovieVideoEncodingError,
  IAutoMovieVideoEncodingPlan,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";
import type {
  IAutoMovieRenderDrawActivity,
  IAutoMovieRenderDrawFrameOptions,
  IAutoMovieRenderDrawnVideoProps,
} from "@automovie/render";

import type { AutoMovieHostCaptureBackend } from "../capture/AutoMovieHostCaptureBackend";
import type { IAutoMovieHostCaptureSessionInput } from "../capture/IAutoMovieHostCaptureSessionInput";
import type { AutoMovieHostFfmpeg } from "../ffmpeg/AutoMovieHostFfmpeg";
import type { DeliveryLoudnessMeter } from "../internal/delivery/DeliveryLoudnessMeter";
import { renderProduction } from "../internal/render/renderProduction";
import { renderVideoImplementation } from "../internal/render/renderVideoImplementation";

/** Public operations for the `automovie render` command. */
export namespace AutoMovieHostRender {
  /** Parsed render options and the remaining capture request. */
  export interface IOptions {
    /** Subject module path, relative to the production or absolute. */
    module: string;

    /** Path of the props JSON file, or null for none. */
    props: string | null;

    /** The output folder, or null for the default. */
    out: string | null;

    /** The graphics backend Chromium draws with. */
    backend: AutoMovieHostCaptureBackend;

    /** Longest silence of the page in one operation, milliseconds. */
    timeout: number;

    /** Beauty samples per side of a pixel, a whole number; two when absent. */
    supersample?: number;

    /** `scene` for the film, `transparent` for a straight-alpha layer. */
    background: "scene" | "transparent";

    /**
     * The delivery to write in place of `background`: `film`, `layer`, or one
     * the production declares under `automovie.deliveries` in its
     * `package.json`.
     */
    delivery?: string;

    /** Directory and source identity for retaining native render frames. */
    checkpoint: ICheckpointRequest | null;

    /** The remaining options, keyed by the capture request grammar. */
    request: IAutoMovieCapturePlanRequest;
    /** Explicitly requested guide passes, omitted for plain video. */
    passes?: readonly string[];

    /** Points followed through the film beside the guide passes. */
    tracks?: readonly IAutoMovieTrackSeed[];

    /**
     * The settings of the pose pass, which name what it draws, a landmark set
     * that the subject adds for its own bodies among it; `coco18` when absent.
     *
     * @todo Waits for a compiled rig to carry its landmark sets. Then `human`
     *   holds the two COCO sets as such data, and `landmarks` leaves.
     */
    pose?: string;

    /**
     * Figure surface points the `coco-wholebody` pose pass draws as feet and
     * inner-face keypoints, reported per figure in the control record.
     */
    landmarks?: readonly IAutoMovieWholeBodyLandmark[];

    /** Whether the forward optical flow is written beside the guide passes. */
    flow?: boolean;

    /** Settings for a non-publishing interval preview, when requested. */
    draft?: IDraftRequest;
  }

  /** A draft's raster and playback settings. */
  export interface IDraftRequest {
    /** Output size, or null for the subject's own. */
    size: IDraftSize | null;

    /** Source samples per second, or null for the subject's own rate. */
    fps: number | null;

    /**
     * Playback speed above zero and at most one.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    slowMotion: number;

    /** Whether to draw diagnostic witness cubes. */
    overlay: boolean;
  }

  /** The pixel size of a draft. */
  export interface IDraftSize {
    /** Even output width in pixels. */
    width: number;

    /** Even output height in pixels. */
    height: number;
  }

  /** The command-line part of a render checkpoint. */
  export interface ICheckpointRequest {
    /**
     * Directory relative to the production root or absolute. With a given
     * identity it holds the frames of that one. Otherwise each set of inputs
     * has its own folder below it.
     */
    directory: string;
    /**
     * SHA-256 of the source inputs, dependencies and assets.
     *
     * @default read by the host from the production's files, the browser, the
     *   packages and the request
     */
    identity?: string;
  }

  /** Inputs to the `automovie render` command operation. */
  export interface IRenderProps {
    options: IOptions;
    observe?: (activity: IAutoMovieRenderDrawActivity) => void;

    /** The production's root folder, the working directory. */
    root: string;

    /** Environment read for `CHROME_PATH` and `FFMPEG_PATH`. */
    env: Readonly<Record<string, string | undefined>>;
  }

  /** How one kind of delivery is drawn, encoded, named and checked. */
  export interface IDeliveryProfile {
    /** The name a render asks for. */
    readonly name: string;

    /** What follows `film` in the file's name, ending in its container. */
    readonly suffix: string;

    /** The folder of this delivery inside the film's own. */
    readonly folder: string;

    /**
     * `scene` encodes the picture. `transparent` keeps each drawn frame with
     * straight alpha and has no sound, because the film it is composited into
     * keeps it. Its guide passes keep in alpha where they drew something.
     */
    readonly background: "scene" | "transparent";

    /**
     * Whether a `scene` delivery carries the film's sound. The figures speak in
     * the picture either way.
     *
     * @default "film"
     */
    readonly audio?: "film" | "none";

    /**
     * How a `scene` delivery is encoded. With its `delivery` the file has that
     * container, codec, pixel format and sound, and is checked against them;
     * without it, it is H.264 with AAC.
     */
    readonly encoding: Omit<IAutoMovieRenderSpec, "frameFormat">;

    /** The content detectors whose findings are reported with the delivery. */
    readonly checks: readonly IAutoMovieDeliveryContentAudit.Detector[];
  }

  /** Input for rendering one subject through its opened draw host. */
  export interface IRenderVideoInput {
    /** The opened draw host. */
    host: IRenderVideoInputHost;
    /** Production directory used to resolve render paths. */
    root: string;
    /** The subject's name, or null for the page's only subject. */
    subject: string | null;
    /** Data the subject module reads, as JSON, or null. */
    props: unknown;
    /** Output folder, relative to the root or absolute. */
    out?: string;
    /** FFmpeg executable. */
    ffmpeg: string;
    /**
     * Guide passes other than `beauty` drawn at every frame into
     * `<out>/controls/`; absent or empty draws the film alone.
     */
    passes?: readonly string[];
    /**
     * Points to follow through the film, written with the cameras into
     * `<out>/controls/record.json`. They need at least one pass.
     */
    tracks?: readonly IAutoMovieTrackSeed[];
    /**
     * The settings of the `pose` pass, which name what it draws, written to its
     * channel's convention record; `coco18` when absent.
     */
    pose?: string;
    /**
     * Figure surface points the `coco-wholebody` pose pass draws as feet and
     * inner-face keypoints. Each landmark's drawn, hidden, unavailable and
     * undrawn frames are written into `<out>/controls/record.json`. They need
     * the `pose` pass with the `coco-wholebody` preset.
     */
    landmarks?: readonly IAutoMovieWholeBodyLandmark[];
    /**
     * Write the forward optical flow from each frame to the next into
     * `<out>/controls/`, as `IAutoMovieControlRecordFlow` states. It needs at
     * least one pass.
     */
    flow?: boolean;
    /**
     * `transparent` renders a straight-alpha layer with no audio into its own
     * folder; absent or `scene` renders the film. Not read with `delivery`.
     */
    background?: "scene" | "transparent";
    /** The delivery to write, for one other than `background` names. */
    delivery?: IDeliveryProfile;
    /** Receive host progress as requests and completed operations occur. */
    observe?: (activity: IAutoMovieRenderDrawActivity) => void;
    /** Retain verified native draw data and reuse it on matching attempts. */
    checkpoint?: ICheckpoint;
  }

  /** Identity and location of an opt-in render checkpoint. */
  export interface ICheckpoint {
    /** Directory relative to the production root or absolute. */
    directory: string;
    /** SHA-256 of the exact subject inputs, dependencies and native assets. */
    identity: string;
    /** Identity of the installed render implementation and selected backend. */
    rendererIdentity: string;
  }

  /** The host object of {@link IRenderVideoInput}. */
  export interface IRenderVideoInputHost {
    /** The render package's operations the render reads. */
    render: IRenderVideoRenderer;

    /** Open the draw page for one subject. */
    session(
      props: IAutoMovieHostCaptureSessionInput,
    ): Promise<IRenderVideoSession>;
  }

  /**
   * An opened draw page for one subject, as `AutoMovieRenderDrawSession` serves
   * it.
   */
  export interface IRenderVideoSession {
    /**
     * What every drawn row records as its backend: the host's launch
     * description, then the renderer string.
     */
    readonly backend: string;

    /** The subject the page created, as a capture plans against it. */
    readonly subject: IAutoMovieCaptureSubject;

    /**
     * Close the draw page.
     *
     * @returns When the page is closed.
     */
    close(): Promise<void>;

    /**
     * Draw one frame through the subject's camera, once per pass in order.
     *
     * Calls overlap: the renderer asks for the next frames, in clock order,
     * before an earlier one settles, and a wrapping session passes them on in
     * the order asked.
     *
     * @param seconds The film second drawn.
     * @param passes The passes, in draw order.
     * @param inspectionDiagnostics `delivery` for an ordered delivery sample,
     *   whose picture stays free of review overlays.
     * @param background `transparent` draws over a transparent background and
     *   returns straight alpha.
     * @param diagnosticPass Collect diagnostics in this pass. Omit to collect
     *   them in every pass.
     * @param options The passes' settings, and the points the first pass
     *   answers.
     * @returns The drawn passes, in the order given.
     */
    frame(
      seconds: number,
      passes: readonly string[],
      inspectionDiagnostics?: IAutoMovieDrawCall["inspectionDiagnostics"],
      background?: IAutoMovieDrawCall["background"],
      diagnosticPass?: string,
      options?: IAutoMovieRenderDrawFrameOptions,
    ): Promise<IAutoMovieDrawnPass[]>;

    /**
     * Provide the dialogue mouths before the first draw.
     *
     * @todo Waits for `film` to return the parameters a sound moves as
     *   ordinary channels, and for `render` to open a session with them. Then
     *   anything can move with a sound, and this method, the plan in
     *   `capturePreparedSession` and the held track of the checkpoint go.
     *
     * @param track The dialogue mouth track.
     * @returns When the subject has taken the track.
     */
    speak(track: IAutoMovieDialogueMouthTrack): Promise<void>;

    /**
     * Measure the forward optical flow from the film picture at
     * `call.seconds` to the one at `call.next`, ordered with the frames asked
     * before it.
     *
     * @param call The two seconds and the raster.
     * @param what What a refusal names.
     * @returns Per pixel from the top-left, `x` right and `y` down in pixels,
     *   `1e10` in both where unknown.
     */
    flow(call: IAutoMovieDrawFlowCall, what: string): Promise<Float32Array>;

    /**
     * Measure the nearest and the farthest surface the film picture at
     * `call.seconds` shows, from which a depth channel takes one range for
     * each shot. Without it the channel keeps the range of a single picture.
     *
     * @param call The second and the raster.
     * @param what What a refusal names.
     * @returns The two distances in metres and the shot shown.
     */
    depth?(
      call: IAutoMovieDrawDepthCall,
      what: string,
    ): Promise<IAutoMovieDrawDepthResult>;
  }

  /** The render package's operations a render reads from its draw host. */
  export interface IRenderVideoRenderer extends IRenderVideoProfileHost {
    /** The drawn video's encoding (`AutoMovieRenderVideo`). */
    readonly AutoMovieRenderVideo: IRenderVideoDraw;

    /**
     * The delivery profile, content audit and release policy
     * (`AutoMovieRenderDelivery`).
     */
    readonly AutoMovieRenderDelivery: IRenderVideoDelivery;
    /**
     * Creates the delivery loudness meter. Defaults to
     * `AutoMovieFilmSound.createLoudnessMeter`.
     */
    createAutoMovieLoudnessMeter?: DeliveryLoudnessMeter;
  }

  /** The drawn video's encoding, as `AutoMovieRenderVideo` serves it. */
  export interface IRenderVideoDraw {
    /**
     * Draw and encode a subject's film.
     *
     * @param props The drawn video's inputs.
     * @returns The encoded video's result.
     */
    renderDrawnVideo(
      props: IAutoMovieRenderDrawnVideoProps,
    ): Promise<
      IAutoMovieResult<
        IAutoMovieDrawnVideoResult,
        IAutoMovieVideoEncodingError,
        IAutoMovieDrawnVideoResult | null
      >
    >;
  }

  /** The render package's delivery profile constants and policy. */
  export interface IRenderVideoProfileHost {
    /**
     * The ITU-T H.273 code points that spell sRGB in an MP4 `colr` box
     * (`AutoMovieRenderMp4SrgbColour`).
     */
    readonly AutoMovieRenderMp4SrgbColour: Readonly<
      IAutoMovieProductionVideoProfile["color"]
    >;

    /** The delivery profile policy (`AutoMovieRenderDelivery`). */
    readonly AutoMovieRenderDelivery: IRenderVideoProfilePolicy;
  }

  /** The delivery profile operations of `AutoMovieRenderDelivery`. */
  export interface IRenderVideoProfilePolicy {
    /**
     * List how an audio track differs from the production AAC profile.
     *
     * @param actual The probed audio track.
     * @returns The differing fields, empty for a conforming track.
     */
    compareAacProfile(
      actual: IAutoMovieProductionAudioProbe,
    ): IAutoMovieProductionProfileFinding[];

    /**
     * List how a track differs from its expected delivery profile.
     *
     * @param props The probed track and its expected profile.
     * @returns The differing fields, empty for a conforming track.
     */
    compareVideoProfile(
      props: IAutoMovieAssertProductionVideoProfileProps,
    ): IAutoMovieProductionProfileFinding[];

    /**
     * Resolve the fixed H.264-in-MP4 delivery profile.
     *
     * @param props The authored raster and rate.
     * @returns The delivery profile.
     */
    resolveVideoProfile(
      props: IAutoMovieResolveProductionVideoProfileProps,
    ): IAutoMovieProductionVideoProfile;
  }

  /** The delivery operations of `AutoMovieRenderDelivery` a render calls. */
  export interface IRenderVideoDelivery
    extends IRenderVideoProfilePolicy, IRenderVideoReleasePolicy {
    /**
     * Audit decoded evidence against commissioned content rules.
     *
     * @param props The decoded evidence and the commissioned presentation.
     * @returns The audit's decision and findings.
     */
    auditContent(
      props: IAutoMovieDeliveryContentAudit.IProps,
    ): IAutoMovieDeliveryContentAudit.IResult;

    /**
     * State what the file of a stated delivery format must hold.
     *
     * @param spec The spec it was encoded with.
     * @param plan Its frame count and exact rate.
     * @param sound Whether a soundtrack was muxed.
     * @returns The ordered duration and streams.
     */
    orderPresentation(
      spec: IAutoMovieRenderSpec,
      plan: Pick<IAutoMovieVideoEncodingPlan, "frameCount" | "frameRate">,
      sound: boolean,
    ): IAutoMovieAuditEncodedPresentationExpected;

    /**
     * List how an encoded file differs from its order.
     *
     * @param probe What the file holds.
     * @param expected What it was ordered to hold.
     * @returns The differences, empty for a file as ordered.
     */
    compareEncodedPresentation(
      probe: IAutoMovieAuditEncodedPresentationProbe,
      expected: IAutoMovieAuditEncodedPresentationExpected,
    ): IAutoMovieAuditEncodedPresentationExpected.IDifference[];
  }

  /** The release decisions of `AutoMovieRenderDelivery`. */
  export interface IRenderVideoReleasePolicy {
    /**
     * Only confirmed errors are listed with the delivery.
     *
     * @param finding The inspection finding.
     * @returns Whether it is one.
     */
    isBlockingInspectionFinding(
      finding: IAutoMovieInspectionDiagnostics.IFinding,
    ): boolean;

    /**
     * Required coverage is unresolved when deferred or unsupported.
     *
     * @param coverage The coverage row.
     * @returns Whether it leaves required coverage unresolved.
     */
    isUnresolvedRequiredCoverage(
      coverage: IAutoMovieInspectionDiagnostics.ICoverage,
    ): boolean;
  }

  /** Result paths and frame count for one rendered subject. */
  export interface IRenderVideoResult {
    /** Path of the published video file. */
    video: string;

    /** Path of the published `render-report.json`. */
    report: string;

    /** Number of frames encoded. */
    frames: number;
    /** The path of the installed controls directory, or null when absent. */
    controls: string | null;
    /** The backend that actually drew the source frames. */
    backend: string;
  }

  /** The file published for a render attempt that encoded no film. */
  export interface IRenderFailureOutput {
    /** Report containing the attempt's diagnostics and measurements. */
    readonly report: string;
  }

  /**
   * Publish one subject's video with what its delivery checks find.
   *
   * No finding keeps the video back: each one is a warning of the result and an
   * entry of the report. An attempt that encodes no video preserves the last
   * one. Its report includes available progress, frame receipts and scene audit.
   * A checkpoint retains verified source frames.
   *
   * The default is the film, with optional guide passes in `controls/`. A
   * transparent render writes a silent straight-alpha layer in its own folder.
   */
  export function renderVideo(
    props: AutoMovieHostRender.IRenderVideoInput,
    run: AutoMovieHostFfmpeg.IRun | undefined = undefined,
  ): Promise<
    IAutoMovieResult<
      IRenderVideoResult,
      IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
      IRenderFailureOutput | null
    >
  > {
    return renderVideoImplementation(props, run);
  }

  /** A bounded preview that has not been published. */
  export interface IDraftOutput {
    output: string;
    frames: number;
    backend: string;
  }

  /** Result of the selected publication or preview operation. */
  export type IRenderResult = IDraftReceipt | IVideoReceipt;

  /** Preview result without a published video. */
  export interface IDraftReceipt {
    /** The requested operation. */
    type: "draft";
    /** Preview output or diagnostic findings. */
    result: IAutoMovieResult<
      IDraftOutput,
      IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError,
      null
    >;
  }

  /** Published video attempt with its requested passes. */
  export interface IVideoReceipt {
    /** The requested operation. */
    type: "video";
    /** Published video or the available partial result. */
    result: IAutoMovieResult<
      IRenderVideoResult,
      IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
      IRenderFailureOutput | null
    >;
    /** Requested guide pass names. */
    passes: readonly string[];
  }

  /** Render an admitted video or preview request. */
  export async function render(
    props: AutoMovieHostRender.IRenderProps,
  ): Promise<IRenderResult> {
    return renderProduction(props);
  }
}
