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
import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import type { IFfmpegPipe } from "../ffmpeg/IFfmpegPipe";
import { openFfmpegPipe } from "../ffmpeg/openFfmpegPipe";
import type { IFrameBufferSlot } from "../page/IFrameBufferSlot";
import { createFrameBufferSlot } from "../page/createFrameBufferSlot";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { DELIVERY_PROFILES } from "./DELIVERY_PROFILES";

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
  const { root, env, options, request }: IRunRenderDraftProps = props;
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
      ...(options.supersample === undefined
        ? {}
        : { supersample: options.supersample }),
    }, slot);
  let stage: string | undefined;
  const retired: IAutoMovieVideoEncodingError[] = [];
  let outcome: IAutoMovieResult<
    AutoMovieHostRender.IDraftOutput,
    IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError,
    null
  >;
  try {
    outcome = await draft(sampling);
  } catch (primary: unknown) {
    await dispose();
    if (retired.length !== 0)
      throw new AggregateError(
        [primary, ...retired.map(({ value }) => value)],
        "Draft rendering and resource retirement failed",
        { cause: primary },
      );
    throw primary;
  }
  await dispose();
  if (retired.length === 0) return outcome;
  return outcome.success
    ? {
        ...outcome,
        warnings: [
          ...(outcome.warnings ?? []),
          ...retired.map(
            (finding): IAutoMovieVideoEncodingError => ({
              ...finding,
              severity: "warning",
            }),
          ),
        ],
      }
    : { ...outcome, errors: [...outcome.errors, ...retired] };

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
    const folder: string = path.resolve(
      root,
      options.out ??
        readProductionLayout(root).film(session.subject.name, "previews"),
    );
    await fs.mkdir(folder, { recursive: true });
    const directory: string = await fs.mkdtemp(path.join(folder, ".draft-"));
    stage = directory;
    const filename: string = "draft.mp4";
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
          const encoder: IFfmpegPipe = openFfmpegPipe(props.ffmpeg, [
            ...FFMPEG_LOG_OPTIONS,
            ...args,
          ]);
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
    if (!rendered.success) return rendered;
    const output: string = path.join(folder, filename);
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
  async function retire(
    path: string,
    release: () => Promise<void>,
  ): Promise<void> {
    try {
      await release();
    } catch (cause: unknown) {
      retired.push({
        domain: "video-encoding",
        kind: "cleanup",
        severity: "error",
        path,
        value: cause,
        expected: "Release the draft's temporary resource.",
        reason: cause instanceof Error ? cause.message : String(cause),
        fix: "Clear the reported temporary resource before retrying.",
      });
    }
  }
  async function dispose(): Promise<void> {
    if (stage !== undefined) {
      const target: string = stage;
      await retire("$input.stage", (): Promise<void> =>
        fs.rm(target, { recursive: true, force: true }),
      );
    }
    await retire("$input.sessionHost.close", (): Promise<void> =>
      closeCaptureHost(sessionHost),
    );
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
}
