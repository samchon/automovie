import type {
  AutoMovieGuidePass,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureRequestSource,
} from "@automovie/interface";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as path from "node:path";

import { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import type { IAutoMovieCliCaptureSessionInput } from "../../capture/IAutoMovieCliCaptureSessionInput";
import type { AutoMovieCliRender } from "../../render/AutoMovieCliRender";
import type { AutoMovieCliRenderTypes } from "../../render/AutoMovieCliRenderTypes";
import type { FfmpegStaticPath } from "../ffmpeg/FfmpegStaticPath";
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { parseJsonFile } from "../file/parseJsonFile";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { formatCount } from "../text/formatCount";
import { assertRenderBackgroundPasses } from "./assertRenderBackgroundPasses";
import { assertRenderRequestKeys } from "./assertRenderRequestKeys";
import { createRenderProgressObserver } from "./createRenderProgressObserver";
import { readRenderOptions } from "./readRenderOptions";
import { renderVideoImplementation } from "./renderVideoImplementation";

/** Run the requested production render with its configured host. */
export async function runRenderCommand(
  props: AutoMovieCliRenderTypes.RenderProps,
): Promise<number> {
  const { root }: AutoMovieCliRenderTypes.RenderProps = props;
  const render: IProductionRender = loadProductionDependency<IProductionRender>(
    root,
    "@automovie/render",
  );
  const options: AutoMovieCliRenderTypes.Options = readRenderOptions(
    render.AutoMovieRenderCapture.readArguments(props.args),
  );

  // The request names the subject and the control passes; a render draws its whole clock through its own camera, so no other key applies.
  const request: IAutoMovieCapturePlanRequest =
    render.AutoMovieRenderCapture.parsePlanRequest(options.request);
  assertRenderRequestKeys(options.request.keys());
  const passes: string[] = options.request.has("passes")
    ? render.AutoMovieRenderDraw.admitControlPasses(request.passes)
    : [];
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
    load: (id: "ffmpeg-static"): FfmpegStaticPath =>
      loadProductionDependency<FfmpegStaticPath>(root, id),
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
  // Live progress goes to stderr, apart from the machine-readable report the
  // attempt writes.
  const observe: ReturnType<typeof createRenderProgressObserver> =
    createRenderProgressObserver(
      (text: string): void => {
        process.stderr.write(text);
      },
      (): number => performance.now(),
    );
  try {
    const written: Awaited<ReturnType<typeof renderVideoImplementation>> =
      await renderVideoImplementation({
        host: {
          render,
          async session(
            sessionProps: IAutoMovieCliCaptureSessionInput,
          ): Promise<AutoMovieCliRender.IRenderVideoSession> {
            owner.opening ??= AutoMovieCliCaptureHost.open({
              root,
              module: options.module,
              backend: options.backend,
              timeout: options.timeout,
              env: props.env,
            }).then((host: AutoMovieCliCaptureHost): AutoMovieCliCaptureHost => {
              owner.host = host;
              return host;
            });
            const host: AutoMovieCliCaptureHost = await owner.opening;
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
        observe,
      });
    process.stdout.write(
      `render: ${formatCount(written.frames, "frame")} into ${written.video}\nbackend ${written.backend}\n${written.report}\n` +
        (written.controls === null
          ? ""
          : `controls ${passes.join(",")} in ${written.controls}\n`),
    );
    return 0;
  } finally {
    await owner.host?.close();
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
  opening?: Promise<AutoMovieCliCaptureHost>;
  host?: AutoMovieCliCaptureHost;
}
