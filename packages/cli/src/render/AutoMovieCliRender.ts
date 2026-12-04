import type {
  AutoMovieGuidePass,
  AutoMovieInspectionShade,
  IAutoMovieAssertProductionVideoProfileProps,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureRequestSource,
  IAutoMovieCaptureSubject,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawCall,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieLoudnessMeter,
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionVideoProfile,
  IAutoMovieResolveProductionVideoProfileProps,
} from "@automovie/interface";
import type {
  IAutoMovieRenderDrawActivity,
  IAutoMovieRenderDrawnVideoProps,
} from "@automovie/render";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as path from "node:path";

import { AutoMovieCliCaptureHost } from "../capture/AutoMovieCliCaptureHost";
import type { IAutoMovieCliCaptureSessionInput } from "../capture/IAutoMovieCliCaptureSessionInput";
import type { AutoMovieCliFfmpeg } from "../ffmpeg/AutoMovieCliFfmpeg";
import type { AutoMovieFfmpegStaticPath } from "../internal/ffmpeg/AutoMovieFfmpegStaticPath";
import { resolveFfmpeg } from "../internal/ffmpeg/resolveFfmpeg";
import { runFfmpeg } from "../internal/ffmpeg/runFfmpeg";
import { readPageBackend } from "../internal/page/readPageBackend";
import { readPageTimeout } from "../internal/page/readPageTimeout";
import { splitPageHostOptions } from "../internal/page/splitPageHostOptions";
import { AutoMovieCliProduction } from "../production/AutoMovieCliProduction";
import type { AutoMovieCliRenderTypes } from "./AutoMovieCliRenderTypes";
import { renderVideoImplementation } from "../internal/render/renderVideoImplementation";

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
    const { taken, request }: ReturnType<typeof splitPageHostOptions> =
      splitPageHostOptions(values, AutoMovieCliRender.OPTIONS, "Render");
    const module: string | undefined = taken.get("module");
    if (module === undefined)
      throw new Error(
        "Render needs --module <subject module>, the module whose subjects the draw page offers",
      );
    const backend: ReturnType<typeof readPageBackend> = readPageBackend(
      taken.get("backend"),
      "Render",
    );
    const background: string = taken.get("background") ?? "scene";
    if (background !== "scene" && background !== "transparent")
      throw new Error(
        `Render --background "${background}" is not scene or transparent`,
      );
    const checkpointDir: string | undefined = taken.get("checkpoint-dir");
    const checkpointIdentity: string | undefined = taken.get(
      "checkpoint-identity",
    );
    let checkpoint: AutoMovieCliRenderTypes.ICheckpointRequest | null = null;
    if (checkpointDir !== undefined && checkpointIdentity !== undefined) {
      if (!/^[a-f0-9]{64}$/u.test(checkpointIdentity))
        throw new Error(
          "Render --checkpoint-identity needs 64 lowercase SHA-256 digits",
        );
      checkpoint = { directory: checkpointDir, identity: checkpointIdentity };
    } else if (checkpointDir !== undefined || checkpointIdentity !== undefined)
      throw new Error(
        "Render needs --checkpoint-dir and --checkpoint-identity together",
      );
    return {
      module,
      props: taken.get("props") ?? null,
      out: taken.get("out") ?? null,
      backend,
      timeout: readPageTimeout(taken.get("timeout-ms")),
      request,
      background,
      checkpoint,
    };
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
    run: RunFfmpeg = runFfmpeg,
  ): Promise<AutoMovieCliRender.IRenderVideoResult> {
    return renderVideoImplementation(props, run);
  }

  /** Run `automovie render` in a production. */
  export async function render(
    props: AutoMovieCliRenderTypes.RenderProps,
  ): Promise<number> {
    const { root } = props;
    const render: IProductionRender = AutoMovieCliProduction.loadModule<IProductionRender>(
      root,
      "@automovie/render",
    );
    const options: AutoMovieCliRenderTypes.Options = AutoMovieCliRender.readOptions(
      render.AutoMovieRenderCapture.readArguments(props.args),
    );

    // The request names the subject and the control passes; a render draws its whole clock through its own camera, so no other key applies.
    const request: IAutoMovieCapturePlanRequest =
      render.AutoMovieRenderCapture.parsePlanRequest(options.request);
    for (const key of options.request.keys())
      if (key !== "subject" && key !== "passes")
        throw new Error(
          `Render draws a subject's whole clock through its own camera; the request key --${key} does not apply, only --subject and --passes`,
        );
    const passes: string[] = options.request.has("passes")
      ? render.AutoMovieRenderDraw.admitControlPasses(request.passes)
      : [];
    if (options.background === "transparent" && passes.length !== 0)
      throw new Error(
        "Render --background transparent draws the beauty layer alone; guide passes keep their own black background, so --passes does not apply",
      );
    const data: unknown =
      options.props === null
        ? null
        : JSON.parse(
            await fs.readFile(path.resolve(root, options.props), "utf8"),
          );
    const ffmpeg: string = resolveFfmpeg({
      env: props.env,
      load: (id: "ffmpeg-static"): AutoMovieFfmpegStaticPath =>
        AutoMovieCliProduction.loadModule<AutoMovieFfmpegStaticPath>(root, id),
    });
    const checkpoint: AutoMovieCliRender.ICheckpoint | undefined =
      options.checkpoint === null
        ? undefined
        : {
            ...options.checkpoint,
            rendererIdentity: createHash("sha256")
              .update(
                JSON.stringify([
                  options.module,
                  options.backend,
                  props.env.CHROME_PATH ?? null,
                ]),
              )
              .update(
                await fs.readFile(
                  createRequire(path.join(root, "package.json")).resolve(
                    "@automovie/render",
                  ),
                ),
              )
              .digest("hex"),
          };

    // Open the host within the attempt so build and launch failures can leave a
    // report when the output folder is known.
    const owner: IProductionRenderOwner = {};
    let nextFrameMessage: number = 0;
    // Live progress goes to stderr at most once a second per drawn frame, apart
    // from the machine-readable report the attempt writes.
    function observe(activity: IAutoMovieRenderDrawActivity): void {
      if (activity.type !== "requested") return;
      if (activity.stage === "draw-frame" && activity.frame !== undefined) {
        const now: number = performance.now();
        if (now < nextFrameMessage) return;
        nextFrameMessage = now + 1_000;
        process.stderr.write(
          `render: drawing frame ${activity.frame + 1}/${activity.frameCount} at ${activity.seconds} s\n`,
        );
      } else if (
        activity.stage === "mount" ||
        activity.stage === "encode" ||
        activity.stage === "audit" ||
        activity.stage === "publish"
      )
        process.stderr.write(`render: ${activity.stage}\n`);
    }
    try {
      const written: Awaited<ReturnType<typeof renderVideoImplementation>> =
        await renderVideoImplementation({
          host: {
            render,
            async session(
              sessionProps: IAutoMovieCliCaptureSessionInput,
            ): Promise<AutoMovieCliRender.IRenderVideoSession> {
              owner.host = await AutoMovieCliCaptureHost.open({
                root,
                module: options.module,
                backend: options.backend,
                timeout: options.timeout,
                env: props.env,
              });
              return owner.host.session(sessionProps);
            },
          },
          root,
          subject: request.subject,
          props: data,
          ...(options.out === null ? {} : { out: options.out }),
          ffmpeg,
          passes,
          background: options.background,
          ...(checkpoint === undefined ? {} : { checkpoint }),
          observe,
        });
      process.stdout.write(
        `render: ${written.frames} frames into ${written.video}\nbackend ${written.backend}\n${written.report}\n` +
          (written.controls === null
            ? ""
            : `controls ${passes.join(",")} in ${written.controls}\n`),
      );
      return 0;
    } finally {
      await owner.host?.close();
    }
  }
}

interface IProductionRender extends AutoMovieCliRender.IRenderVideoRenderer {
  readonly AutoMovieRenderCapture: IProductionRenderCapture;
  readonly AutoMovieRenderDraw: IProductionRenderDraw;
}

interface IProductionRenderCapture {
  readArguments(argv: readonly string[]): Map<string, string>;
  parsePlanRequest(
    source: IAutoMovieCaptureRequestSource,
  ): IAutoMovieCapturePlanRequest;
}

interface IProductionRenderDraw {
  admitControlPasses(
    passes: readonly string[],
  ): Exclude<AutoMovieGuidePass, "beauty">[];
}

interface IProductionRenderOwner {
  host?: AutoMovieCliCaptureHost;
}
