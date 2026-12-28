import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSamplingEven,
  IAutoMovieDrawCall,
  IAutoMovieDrawnPicture,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type {
  AutoMovieRenderDrawSession,
  AutoMovieRenderVideo,
  IAutoMovieRenderDrawnVideoProps,
} from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import type { IOpenedCaptureHost } from "../capture/IOpenedCaptureHost";
import { closeCaptureHost } from "../capture/closeCaptureHost";
import { openCaptureHost } from "../capture/openCaptureHost";
import { openCaptureSession } from "../capture/openCaptureSession";
import { checkInterruption } from "../command/checkInterruption";
import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import type { IFfmpegPipe } from "../ffmpeg/IFfmpegPipe";
import { openFfmpegPipe } from "../ffmpeg/openFfmpegPipe";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { stopFfmpegOnAbort } from "../ffmpeg/stopFfmpegOnAbort";
import type { IFrameBufferSlot } from "../page/IFrameBufferSlot";
import { createFrameBufferSlot } from "../page/createFrameBufferSlot";
import { createCaptureSdkReader } from "../production/imports/createCaptureSdkReader";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IPublicationGuard } from "../publication/IPublicationGuard";
import { assertUnlinkedDirectory } from "../publication/assertUnlinkedDirectory";
import { preparePublicationGuard } from "../publication/preparePublicationGuard";
import { verifyPublicationGuard } from "../publication/verifyPublicationGuard";
import { DELIVERY_PROFILES } from "./DELIVERY_PROFILES";
import { finishRender } from "./finishRender";
import { releaseRenderOutput } from "./releaseRenderOutput";
import { reserveRenderOutput } from "./reserveRenderOutput";

/** Stream a bounded review clip to its own file and release the draw host. */
export async function runRenderDraft(
  props: IRunRenderDraftProps,
): Promise<
  IAutoMovieResult<
    AutoMovieHostRender.IDraftOutput,
    IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError,
    null
  >
> {
  const { root, env, options, request, signal }: IRunRenderDraftProps = props;
  const sampling: typeof request.sampling = request.sampling;
  if (sampling.kind !== "even" || request.views.length !== 1)
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "video-encoding",
          kind: "preview-range",
          severity: "error",
          path: "$input.request",
          value: { sampling: request.sampling, views: request.views },
          expected:
            "An evenly sampled interval in exactly one inspection view.",
          reason: "Render --draft needs one view and an even interval",
          fix: "Choose one view and a from and to interval.",
        },
      ],
    };
  const slot: IFrameBufferSlot = createFrameBufferSlot();
  const sessionHost: IOpenedCaptureHost =
    await openCaptureHost({
      root,
      env,
      module: options.module,
      backend: options.backend,
      timeout: options.timeout,
      sdkIdentity: createCaptureSdkReader(root),
      ...(options.supersample === undefined
        ? {}
        : { supersample: options.supersample }),
      signal,
    }, slot);
  let stage: string | undefined;
  let reservation: string | undefined;
  let ticket: string | undefined;
  let opened: AutoMovieRenderDrawSession | undefined;
  return finishRender(() => draft(sampling), [
    {
      path: "$input.session.close",
      release: async (): Promise<void> => {
        await opened?.close();
      },
    },
    {
      path: "$input.stage",
      release: async (): Promise<void> => {
        if (stage !== undefined)
          await fs.rm(stage, { recursive: true, force: true });
      },
    },
    {
      path: "$input.reservation",
      release: async (): Promise<void> => {
        if (reservation !== undefined && ticket !== undefined)
          await releaseRenderOutput(reservation, ticket);
      },
    },
    {
      path: "$input.sessionHost.close",
      release: (): Promise<void> => closeCaptureHost(sessionHost),
    },
  ]);

  async function draft(
    interval: IAutoMovieCaptureSamplingEven,
  ): Promise<
    IAutoMovieResult<
      AutoMovieHostRender.IDraftOutput,
      IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError,
      null
    >
  > {
    const session: AutoMovieRenderDrawSession = await openCaptureSession(
      sessionHost,
      {
        subject: request.subject,
        props: props.data,
      },
    );
    opened = session;
    const folder: string = path.resolve(
      root,
      options.out ??
        readProductionLayout(root).film(session.subject.name, "previews"),
    );
    await assertUnlinkedDirectory(folder, { root, create: true });
    const directory: string = await fs.mkdtemp(path.join(folder, ".draft-"));
    stage = directory;
    reservation = path.join(folder, ".draft-publish");
    ticket = await reserveRenderOutput(directory, reservation, folder);
    const filename: string = "draft.mp4";
    const output: string = path.join(folder, filename);
    const publicationGuard: IPublicationGuard = await preparePublicationGuard({
      root,
      parent: folder,
      targets: [output],
    });
    const outputPath: string = path.join(directory, filename);
    const { from, to }: IAutoMovieCaptureSamplingEven = interval;
    const { size, fps, slowMotion, overlay }: AutoMovieHostRender.IDraftRequest =
      options.draft;
    const inspection: typeof request.inspection = request.inspection;
    let written: Uint8Array | undefined;
    const rendered: IAutoMovieResult<
      IAutoMovieDrawnVideoResult,
      IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError,
      null
    > = await props.render({
      width: size?.width ?? session.subject.width,
      height: size?.height ?? session.subject.height,
      fps: fps ?? session.subject.fps,
      slowMotion,
      overlay,
      session: {
        subject: session.subject,
        draw(
          call: IAutoMovieDrawCall,
          label: string,
        ): Promise<IAutoMovieDrawnPicture> {
          // Preview draws are serial. The previous write has completed and
          // Render has hashed that picture before asking for the next one.
          if (written !== undefined) slot.release(written);
          written = undefined;
          return session.draw(call, label);
        },
      },
      spec: DELIVERY_PROFILES.film.encoding,
      from,
      to: to ?? session.subject.durationSeconds,
      view: request.views[0]!,
      request: {
        ...inspection,
        marks: [
          ...inspection.marks,
          ...(inspection.grid === null
            ? []
            : ["grid", "grid/axis", "grid/origin"]),
          ...(inspection.trail.length === 0 ? [] : ["trail", "trail/now"]),
        ],
      },
      outputPath,
      streamEncode: {
        begin: async (
          args: readonly string[],
        ): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => {
          const encoder: IFfmpegPipe = openFfmpegPipe(
            props.ffmpeg,
            [...FFMPEG_LOG_OPTIONS, ...args],
            undefined,
            stopFfmpegOnAbort(runFfmpeg, signal),
          );
          return {
            writeFrame: async ({
              rgba,
            }: IAutoMovieRenderDrawnVideoProps.IStreamFrame): Promise<void> => {
              await encoder.write(rgba);
              written = rgba;
            },
            end: async (): Promise<void> => {
              await encoder.finish();
            },
            abort: (): Promise<void> => encoder.abort(),
          };
        },
      },
    });
    // Its findings would tell only of the browser and encoder that it lost.
    await checkInterruption(signal);
    if (!rendered.success) return rendered;
    await verifyPublicationGuard(publicationGuard);
    await fs.rename(outputPath, output);
    return {
      ...rendered,
      value: {
        output,
        frames: rendered.value.frames.length,
        backend: session.backend,
      },
    };
  }
}

interface IRunRenderDraftProps {
  root: string;
  env: AutoMovieHostRender.IRenderProps["env"];
  options: AutoMovieHostRender.IOptions & {
    draft: AutoMovieHostRender.IDraftRequest;
  };
  request: IAutoMovieCapturePlanRequest;
  data: unknown;
  ffmpeg: string;
  render: typeof AutoMovieRenderVideo.renderPreview;

  /** Stops the draft until it takes its place, and keeps the former one. */
  signal?: AbortSignal;
}
