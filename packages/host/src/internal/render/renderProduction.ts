import type {
  IAutoMovieDeliveryDecodeError,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type { AutoMovieRenderVideo } from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { IAutoMovieHostCaptureSessionInput } from "../../capture/IAutoMovieHostCaptureSessionInput";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { formatCacheBytes } from "../cache/formatCacheBytes";
import type { IOpenedCaptureHost } from "../capture/IOpenedCaptureHost";
import { closeCaptureHost } from "../capture/closeCaptureHost";
import { openCaptureHost } from "../capture/openCaptureHost";
import { openCaptureSession } from "../capture/openCaptureSession";
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { hashText } from "../file/hashText";
import { parseJsonFile } from "../file/parseJsonFile";
import type { IFrameBufferSlot } from "../page/IFrameBufferSlot";
import { createFrameBufferSlot } from "../page/createFrameBufferSlot";
import type { IStorageLimit } from "../production/IStorageLimit";
import { createCaptureSdkReader } from "../production/imports/createCaptureSdkReader";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { readStorageLimit } from "../production/readStorageLimit";
import type { IRenderCheckpointTrim } from "./IRenderCheckpointTrim";
import type { IRenderInputs } from "./IRenderInputs";
import { createRenderIdentityReader } from "./createRenderIdentityReader";
import { finishRender } from "./finishRender";
import { readDeliveryProfile } from "./readDeliveryProfile";
import { renderVideoImplementation } from "./renderVideoImplementation";
import { runRenderDraft } from "./runRenderDraft";
import { trimRenderCheckpoints } from "./trimRenderCheckpoints";

/** Run the requested production render with its configured host. */
export async function renderProduction(
  props: AutoMovieHostRender.IRenderProps,
): Promise<AutoMovieHostRender.IRenderResult> {
  const { root }: AutoMovieHostRender.IRenderProps = props;
  const render: IProductionRender = loadProductionDependency<IProductionRender>(
    root,
    "@automovie/render",
  );
  const options: AutoMovieHostRender.IOptions = props.options;

  const { request, passes = [] }: AutoMovieHostRender.IOptions = options;
  // Both are recorded beside the control channels. Without a channel the film is
  // rendered alone.
  const hasPasses: boolean = passes.length !== 0;
  const tracks: AutoMovieHostRender.IOptions["tracks"] = hasPasses
    ? options.tracks
    : undefined;
  const flow: boolean = hasPasses && options.flow === true;
  if (!hasPasses && options.tracks !== undefined)
    console.error(
      "Render --track is recorded beside control channels and needs --passes. The film is rendered without the tracks.",
    );
  if (!hasPasses && options.flow === true)
    console.error(
      "Render --flow is written beside control channels and needs --passes. The film is rendered without the flow.",
    );
  const data: unknown =
    options.props === null
      ? null
      : parseJsonFile(
          await fs.readFile(path.resolve(root, options.props), "utf8"),
          options.props,
        );
  const ffmpeg: string = resolveFfmpeg({
    env: props.env,
    load: (id: "ffmpeg-static"): string | null =>
      loadProductionDependency<string | null>(root, id),
  });
  if (options.draft !== undefined) {
    const draft: IAutoMovieResult<
      AutoMovieHostRender.IDraftOutput,
      IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError,
      null
    > = await runRenderDraft({
      root,
      env: props.env,
      options: { ...options, draft: options.draft },
      request,
      data,
      ffmpeg,
      render: render.AutoMovieRenderVideo.renderPreview,
      signal: props.signal,
    });
    return { type: "draft", result: draft };
  }
  const delivery: AutoMovieHostRender.IDeliveryProfile = readDeliveryProfile(
    root,
    options.delivery ??
      (options.background === "transparent" ? "layer" : "film"),
    render.AutoMovieRenderVideo.DELIVERY_FORMATS,
  );
  const sdkIdentity = createCaptureSdkReader(root);
  const requested = options.checkpoint?.directory;
  const readIdentity: (() => Promise<IRenderInputs>) | undefined =
    requested === undefined
      ? undefined
      : createRenderIdentityReader({
          root,
          env: props.env,
          outputs: [
            requested,
            ...(options.out === null ? [] : [options.out]),
          ],
        });
  let checkpoint: AutoMovieHostRender.ICheckpoint | undefined;
  let inputs: IRenderInputs | undefined;
  // Read before the drawing, so that a wrong setting costs no frame.
  const limit: IStorageLimit = readStorageLimit(root, "checkpoints", {
    maximumBytes: null,
    maximumDays: null,
  });
  if (requested !== undefined && readIdentity !== undefined) {
    const rendererIdentity: string = hashText(
      JSON.stringify([
        options.module,
        options.backend,
        options.supersample ?? null,
        props.env.CHROME_PATH ?? null,
        await sdkIdentity(),
      ]),
    );
    inputs = await readIdentity();
    const { identity } = inputs;
    checkpoint = {
      identity,
      rendererIdentity,
      // Each set of inputs keeps its own frames, so an edit starts a new
      // folder and the frames of the former inputs stay whole.
      directory: path.join(
        requested,
        hashText(
          JSON.stringify([
            identity,
            rendererIdentity,
            request.subject,
            data,
            delivery,
            passes,
            tracks ?? [],
            options.pose ?? null,
            flow,
          ]),
        ).slice(0, 16),
      ),
    };
  }

  // Open the host within the attempt so build and launch failures can leave a
  // report when the output folder is known.
  const owner: IProductionRenderOwner = {};
  const slot: IFrameBufferSlot = createFrameBufferSlot();
  try {
    const result: IAutoMovieResult<
      AutoMovieHostRender.IRenderVideoResult,
      IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
      AutoMovieHostRender.IRenderFailureOutput | null
    > = await finishRender(() => renderVideoImplementation({
      host: {
        render,
        async session(
          sessionProps: IAutoMovieHostCaptureSessionInput,
        ): Promise<AutoMovieHostRender.IRenderVideoSession> {
          owner.opening ??= openCaptureHost({
            root,
            module: options.module,
            backend: options.backend,
            timeout: options.timeout,
            ...(options.supersample === undefined
              ? {}
              : { supersample: options.supersample }),
            env: props.env,
            // One host serves every session of the render; reuse its
            // prepared skins instead of re-reading them per session.
            reuseArchives: true,
            sdkIdentity,
            signal: props.signal,
          }, slot).then(
            (
              host: IOpenedCaptureHost,
            ): IOpenedCaptureHost => {
              owner.host = host;
              return host;
            },
          );
          const host: IOpenedCaptureHost = await owner.opening;
          return openCaptureSession(host, sessionProps);
        },
      },
      root,
      subject: request.subject,
      props: data,
      ...(options.out === null ? {} : { out: options.out }),
      ffmpeg,
      passes,
      ...(tracks === undefined ? {} : { tracks }),
      ...(options.pose === undefined ? {} : { pose: options.pose }),
      ...(flow ? { flow: true } : {}),
      delivery,
      ...(checkpoint === undefined ? {} : { checkpoint }),
      ...(props.observe === undefined ? {} : { observe: props.observe }),
      signal: props.signal,
    }, undefined, slot, inputs), [
      {
        path: "delivery.host.close",
        release: async (): Promise<void> => {
          if (owner.host !== undefined) await closeCaptureHost(owner.host);
        },
      },
      {
        path: "delivery.checkpoint.remove",
        // The page reads assets while it draws. An input edited meanwhile may show
        // in some of the kept frames, so none of them may be used again.
        release: async (): Promise<void> => {
          if (
            checkpoint === undefined ||
            readIdentity === undefined ||
            owner.host === undefined ||
            (await readIdentity()).identity === checkpoint.identity
          )
            return;
          if (inputs?.environment === null) {
            console.error("A production file changed during live drawing. The film may show both states.");
            return;
          }
          const kept: string = path.resolve(root, checkpoint.directory);
          await fs.rm(kept, { recursive: true, force: true });
          console.error(
            `A file of the production changed while its frames were drawn. The film may show both states, and the kept frames in ${kept} were removed.`,
          );
        },
      },
    ]);
    return { type: "video", result, passes };
  } finally {
    if (checkpoint !== undefined && readIdentity !== undefined && inputs?.environment !== null)
      await tellCheckpointTrim(
        path.resolve(root, requested!),
        path.resolve(root, checkpoint.directory),
        limit,
      );
  }
}

/**
 * Bring the checkpoints of former inputs within the production's limit, and say
 * what they hold. The film is finished, so a failure here is only told.
 */
async function tellCheckpointTrim(
  directory: string,
  current: string,
  limit: IStorageLimit,
): Promise<void> {
  try {
    const { dropped, former }: IRenderCheckpointTrim = await trimRenderCheckpoints(
      directory,
      current,
      limit,
    );
    if (dropped.length > 0)
      console.error(
        `Removed the frames of ${dropped.length} former inputs from ${directory}, ${formatCacheBytes(sumBytes(dropped))}, as automovie.checkpoints asks.`,
      );
    if (former.length > 0)
      console.error(
        `The frames of ${former.length} former inputs hold ${formatCacheBytes(sumBytes(former))} in ${directory}. automovie.checkpoints in package.json limits them.`,
      );
  } catch (error) {
    console.error(
      `The checkpoints in ${directory} were not trimmed:`,
      error instanceof Error ? error.message : String(error),
    );
  }
}

function sumBytes(entries: readonly { readonly bytes: number }[]): number {
  return entries.reduce((sum: number, { bytes }): number => sum + bytes, 0);
}

interface IProductionRender extends AutoMovieHostRender.IRenderVideoRenderer {
  readonly AutoMovieRenderVideo: AutoMovieHostRender.IRenderVideoDraw &
    Pick<typeof AutoMovieRenderVideo, "renderPreview" | "DELIVERY_FORMATS">;
}

interface IProductionRenderOwner {
  opening?: Promise<IOpenedCaptureHost>;
  host?: IOpenedCaptureHost;
}
