import type { IAutoMovieCapturePlanRequest, IAutoMovieCaptureRequestSource, AutoMovieGuidePass } from "@automovie/interface";
import type { IAutoMovieRenderDrawActivity } from "@automovie/render";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as path from "node:path";
import { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import type { IAutoMovieCliCaptureSessionInput } from "../../capture/IAutoMovieCliCaptureSessionInput";
import type { FfmpegStaticPath } from "../ffmpeg/FfmpegStaticPath";
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { AutoMovieCliRender } from "../../render/AutoMovieCliRender";
import type { AutoMovieCliRenderTypes } from "../../render/AutoMovieCliRenderTypes";
import { readRenderOptions } from "./readRenderOptions";
import { renderVideoImplementation } from "./renderVideoImplementation";

/** Run the requested production render with its configured host. */
export async function runRenderCommand(
  props: AutoMovieCliRenderTypes.RenderProps,
): Promise<number> {
  const { root } = props;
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
