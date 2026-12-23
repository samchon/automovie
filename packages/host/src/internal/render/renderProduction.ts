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
import type { IOpenedCaptureHost } from "../capture/IOpenedCaptureHost";
import { closeCaptureHost } from "../capture/closeCaptureHost";
import { openCaptureHost } from "../capture/openCaptureHost";
import { openCaptureSession } from "../capture/openCaptureSession";
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { hashText } from "../file/hashText";
import { parseJsonFile } from "../file/parseJsonFile";
import type { IFrameBufferSlot } from "../page/IFrameBufferSlot";
import { createFrameBufferSlot } from "../page/createFrameBufferSlot";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { createCaptureSdkReader } from "../production/imports/createCaptureSdkReader";
import { assertRenderBackgroundPasses } from "./assertRenderBackgroundPasses";
import { readDeliveryProfile } from "./readDeliveryProfile";
import { renderVideoImplementation } from "./renderVideoImplementation";
import { runRenderDraft } from "./runRenderDraft";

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
  const delivery: AutoMovieHostRender.IDeliveryProfile = readDeliveryProfile(
    root,
    options.delivery ??
      (options.background === "transparent" ? "layer" : "film"),
  );
  assertRenderBackgroundPasses(delivery, passes);
  if (options.tracks !== undefined && passes.length === 0)
    throw new Error(
      "Render --track is recorded beside control channels and needs --passes",
    );
  if (options.flow === true && passes.length === 0)
    throw new Error(
      "Render --flow is written beside control channels and needs --passes",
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
    });
    return { type: "draft", result: draft };
  }
  const sdkIdentity = createCaptureSdkReader(root);
  const checkpoint: AutoMovieHostRender.ICheckpoint | undefined =
    options.checkpoint === null
      ? undefined
      : {
          ...options.checkpoint,
          rendererIdentity: hashText(
            JSON.stringify([
              options.module,
              options.backend,
              options.supersample ?? null,
              props.env.CHROME_PATH ?? null,
              await sdkIdentity(),
            ]),
          ),
        };

  // Open the host within the attempt so build and launch failures can leave a
  // report when the output folder is known.
  const owner: IProductionRenderOwner = {};
  const slot: IFrameBufferSlot = createFrameBufferSlot();
  try {
    const written: IAutoMovieResult<
      AutoMovieHostRender.IRenderVideoResult,
      IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
      AutoMovieHostRender.IRenderFailureOutput | null
    > = await renderVideoImplementation({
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
            reuseSkinArchives: true,
            sdkIdentity,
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
      ...(options.tracks === undefined ? {} : { tracks: options.tracks }),
      ...(options.pose === undefined ? {} : { pose: options.pose }),
      ...(options.landmarks === undefined
        ? {}
        : { landmarks: options.landmarks }),
      ...(options.flow === true ? { flow: true } : {}),
      delivery,
      ...(checkpoint === undefined ? {} : { checkpoint }),
      ...(props.observe === undefined ? {} : { observe: props.observe }),
    }, undefined, slot);
    return { type: "video", result: written, passes };
  } finally {
    if (owner.host !== undefined) await closeCaptureHost(owner.host);
  }
}

interface IProductionRender extends AutoMovieHostRender.IRenderVideoRenderer {
  readonly AutoMovieRenderVideo: AutoMovieHostRender.IRenderVideoDraw &
    Pick<typeof AutoMovieRenderVideo, "renderPreview">;
}

interface IProductionRenderOwner {
  opening?: Promise<IOpenedCaptureHost>;
  host?: IOpenedCaptureHost;
}
