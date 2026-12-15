import type {
  IAutoMovieDeliveryDecodeError,
  IAutoMovieVideoEncodingError,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
} from "@automovie/interface";
import type { AutoMovieRenderVideo } from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { AutoMovieHostCaptureSession } from "../../capture/AutoMovieHostCaptureSession";
import type { IAutoMovieHostCaptureSessionInput } from "../../capture/IAutoMovieHostCaptureSessionInput";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { hashText } from "../file/hashText";
import { parseJsonFile } from "../file/parseJsonFile";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { readProductionSdkIdentity } from "../production/imports/readProductionSdkIdentity";
import { assertRenderBackgroundPasses } from "./assertRenderBackgroundPasses";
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
  assertRenderBackgroundPasses(options.background, passes);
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
  const checkpoint: AutoMovieHostRender.ICheckpoint | undefined =
    options.checkpoint === null
      ? undefined
      : {
          ...options.checkpoint,
          rendererIdentity: hashText(
            JSON.stringify([
              options.module,
              options.backend,
              options.supersample ?? 2,
              props.env.CHROME_PATH ?? null,
              await readProductionSdkIdentity(root, "process"),
            ]),
          ),
        };

  // Open the host within the attempt so build and launch failures can leave a
  // report when the output folder is known.
  const owner: IProductionRenderOwner = {};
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
          owner.opening ??= AutoMovieHostCaptureSession.open({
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
          }).then(
            (
              host: AutoMovieHostCaptureSession,
            ): AutoMovieHostCaptureSession => {
              owner.host = host;
              return host;
            },
          );
          const host: AutoMovieHostCaptureSession = await owner.opening;
          return host.session(sessionProps);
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
      ...(props.observe === undefined ? {} : { observe: props.observe }),
    });
    return { type: "video", result: written, passes };
  } finally {
    await owner.host?.close();
  }
}

interface IProductionRender extends AutoMovieHostRender.IRenderVideoRenderer {
  readonly AutoMovieRenderVideo: AutoMovieHostRender.IRenderVideoDraw &
    Pick<typeof AutoMovieRenderVideo, "renderPreview">;
}

interface IProductionRenderOwner {
  opening?: Promise<AutoMovieHostCaptureSession>;
  host?: AutoMovieHostCaptureSession;
}
