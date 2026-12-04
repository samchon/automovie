import type { IAutoMovieCaptureSubject, AutoMovieInspectionShade, IAutoMovieDrawCall, IAutoMovieDrawnPass, IAutoMovieDialogueMouthTrack, IAutoMovieLoudnessMeter, IAutoMovieDrawnVideoResult, IAutoMovieProductionVideoProfile, IAutoMovieProductionAudioProbe, IAutoMovieAssertProductionVideoProfileProps, IAutoMovieResolveProductionVideoProfileProps, IAutoMovieDeliveryContentAudit, IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type { IAutoMovieRenderDrawActivity, IAutoMovieRenderDrawnVideoProps } from "@automovie/render";
import type { IAutoMovieCliCaptureSessionInput } from "../capture/IAutoMovieCliCaptureSessionInput";
import type { AutoMovieCliFfmpeg } from "../ffmpeg/AutoMovieCliFfmpeg";
import type { AutoMovieCliRenderTypes } from "./AutoMovieCliRenderTypes";
import { renderVideoImplementation } from "../internal/render/renderVideoImplementation";
import { readRenderOptions } from "../internal/render/readRenderOptions";
import { runRenderCommand } from "../internal/render/runRenderCommand";

/** Public operations for the `automovie render` command. */
export namespace AutoMovieCliRender {
  /** Input for rendering one subject through its opened draw host. */
  export interface IRenderVideoInput {
    /** The opened draw host. */
    host: IRenderVideoInputHost;
    /** The production's root folder. */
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
     * `transparent` renders a straight-alpha layer as `film.mov` with no audio,
     * into `media/automovie/<film>/transparent` by default; absent or `scene`
     * renders the film.
     */
    background?: "scene" | "transparent";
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
  export type IRenderVideoInputHost = {
    render: IRenderVideoRenderer;
    session(
      props: IAutoMovieCliCaptureSessionInput,
    ): Promise<IRenderVideoSession>;
  };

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
     * Close the page.
     *
     * @returns When the page is closed.
     */
    close(): Promise<void>;

    /**
     * Draw one delivered frame in every given pass through the subject's own
     * camera, one draw call per pass in the order given.
     *
     * @param seconds The film second drawn.
     * @param passes The passes, in draw order.
     * @param inspectionDiagnostics `delivery` for an ordered delivery sample,
     *   whose picture stays free of review overlays.
     * @param background `transparent` draws over a transparent background and
     *   returns straight alpha.
     * @param diagnosticPass Collect diagnostics in this pass. Omit to collect
     *   them in every pass.
     * @returns The drawn passes, in the order given.
     */
    frame(
      seconds: number,
      passes: readonly AutoMovieInspectionShade[],
      inspectionDiagnostics?: IAutoMovieDrawCall["inspectionDiagnostics"],
      background?: IAutoMovieDrawCall["background"],
      diagnosticPass?: AutoMovieInspectionShade,
    ): Promise<IAutoMovieDrawnPass[]>;

    /**
     * Hand the subject the film's dialogue mouths before the first picture;
     * every later picture carries the mouths the subject read.
     *
     * @param track The dialogue mouth track.
     * @returns When the subject has taken the track.
     */
    speak(track: IAutoMovieDialogueMouthTrack): Promise<void>;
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
     * `AutoMovieEngineSound.createLoudnessMeter`.
     */
    createAutoMovieLoudnessMeter?: (channels: 1 | 2) => IAutoMovieLoudnessMeter;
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
    ): Promise<IAutoMovieDrawnVideoResult>;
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
     * Refuse a probed audio track that differs from the production AAC profile.
     *
     * @param actual The probed audio track.
     */
    assertAacProfile(actual: IAutoMovieProductionAudioProbe): void;

    /**
     * Refuse a probed video track that differs from its expected delivery
     * profile.
     *
     * @param props The probed track and its expected profile.
     */
    assertVideoProfile(
      props: IAutoMovieAssertProductionVideoProfileProps,
    ): void;

    /**
     * Resolve the fixed H.264-in-MP4 profile for an authored raster and rate.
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
     * Audit decoded delivery evidence against its commissioned content rules.
     *
     * @param props The decoded evidence and the commissioned presentation.
     * @returns The audit's decision and findings.
     */
    auditContent(
      props: IAutoMovieDeliveryContentAudit.IProps,
    ): IAutoMovieDeliveryContentAudit.IResult;
  }

  /** The release decisions of `AutoMovieRenderDelivery`. */
  export interface IRenderVideoReleasePolicy {
    /**
     * Decide whether a scene inspection finding blocks delivery: only a
     * confirmed error does.
     *
     * @param finding The inspection finding.
     * @returns Whether it blocks delivery.
     */
    isBlockingInspectionFinding(
      finding: IAutoMovieInspectionDiagnostics.IFinding,
    ): boolean;

    /**
     * Decide whether an inspection coverage row leaves required coverage
     * unresolved: a required row that was deferred or unsupported.
     *
     * @param coverage The coverage row.
     * @returns Whether it leaves required coverage unresolved.
     */
    isUnresolvedRequiredCoverage(
      coverage: IAutoMovieInspectionDiagnostics.ICoverage,
    ): boolean;
  }

  /**
   * Run FFmpeg once with the given arguments, resolving with its error output,
   * where FFmpeg writes its log, when it exits as `accept` allows (status 0 by
   * default) and rejecting otherwise. `output` receives the child's output
   * chunks as it writes them.
   */
  export type RunFfmpeg = (
    binary: string,
    args: readonly string[],
    accept?: (code: number | null) => boolean,
    output?: AutoMovieCliFfmpeg.IOutput,
  ) => Promise<string>;

  /** Result paths and frame count for one rendered subject. */
  export interface IRenderVideoResult {
    /** The path of the rendered video. */
    video: string;
    /** The path of the render report. */
    report: string;
    /** The number of frames written. */
    frames: number;
    /** The path of the installed controls directory, or null when absent. */
    controls: string | null;
    /** The backend that actually drew the source frames. */
    backend: string;
  }

  /**
   * Command options admitted by `readOptions`, written `--<name>`; of the
   * capture request grammar the command takes only `subject`, the subject
   * rendered, and `passes`, the control channels drawn beside the film at
   * every frame.
   */
  export const OPTIONS: readonly string[] = [
    "module",
    "props",
    "out",
    "backend",
    "timeout-ms",
    "background",
    "checkpoint-dir",
    "checkpoint-identity",
  ];

  /** Separate render-owned options from the remaining capture request. */
  export function readOptions(
    values: ReadonlyMap<string, string>,
  ): AutoMovieCliRenderTypes.Options {
    return readRenderOptions(values);
  }

  /**
   * Render one subject and publish its video after the delivery checks pass.
   *
   * An interrupted attempt preserves the last approved video. When its output
   * folder is known, the report includes the latest requested and acknowledged
   * operations, written frame receipts and available scene audit. The render
   * releases its temporary output pictures after reporting what it wrote. A
   * checkpoint retains the verified source frames in its own directory.
   *
   * The default output is `film.mp4`. When requested, guide passes are
   * installed beside it in `controls/`. A transparent render instead publishes
   * a silent straight-alpha `film.mov` in its own layer folder.
   */
  export function renderVideo(
    props: AutoMovieCliRender.IRenderVideoInput,
    run: RunFfmpeg | undefined = undefined,
  ): Promise<AutoMovieCliRender.IRenderVideoResult> {
    return renderVideoImplementation(props, run);
  }

  /** Run `automovie render` in a production. */
  export async function render(
    props: AutoMovieCliRenderTypes.RenderProps,
  ): Promise<number> {
    return runRenderCommand(props);
  }
}
