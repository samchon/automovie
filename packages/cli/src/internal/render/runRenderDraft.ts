import type {
  IAutoMovieCapturePlanRequest,
} from "@automovie/interface";
import type {
  AutoMovieRenderDrawSession,
  AutoMovieRenderVideo,
  IAutoMovieRenderDrawnVideoProps,
} from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import type { AutoMovieCliRenderTypes } from "../../render/AutoMovieCliRenderTypes";
import type { IFfmpegPipe } from "../ffmpeg/IFfmpegPipe";
import { openFfmpegPipe } from "../ffmpeg/openFfmpegPipe";
import { formatCount } from "../text/formatCount";
import { PRODUCTION_RENDER_SPEC } from "./PRODUCTION_RENDER_SPEC";

/** Stream a bounded review clip to its own file and release the draw host. */
export async function runRenderDraft(props: IRunRenderDraftProps): Promise<number> {
  const { root, env, options, request }: IRunRenderDraftProps = props;
  if (request.sampling.kind !== "even" || request.views.length !== 1)
    throw new Error("Render --draft needs one view and an even interval");
  const sessionHost: AutoMovieCliCaptureHost = await AutoMovieCliCaptureHost.open({
    root,
    env,
    module: options.module,
    backend: options.backend,
    timeout: options.timeout,
  });
  try {
    const session: AutoMovieRenderDrawSession = await sessionHost.session({
      subject: request.subject,
      props: props.data,
    });
    const folder: string = path.resolve(
      root,
      options.out ?? path.join("media", "automovie", session.subject.name, "previews"),
    );
    await fs.mkdir(folder, { recursive: true });
    const stage: string = await fs.mkdtemp(path.join(folder, ".draft-"));
    try {
      const filename: string = "draft.mp4";
      const outputPath: string = path.join(stage, filename);
      const { from, to, rate }: typeof request.sampling = request.sampling;
      const inspection: typeof request.inspection = request.inspection;
      const rendered: Awaited<ReturnType<typeof props.render>> = await props.render({
        ...options.draft,
        session,
        spec: PRODUCTION_RENDER_SPEC,
        from,
        to: to ?? session.subject.durationSeconds,
        fps: rate,
        view: request.views[0]!,
        request: {
          ...inspection,
          marks: [
            ...inspection.marks,
            ...(inspection.grid === null ? [] : ["grid", "grid/axis", "grid/origin"]),
            ...(inspection.trail.length === 0 ? [] : ["trail", "trail/now"]),
          ],
        },
        outputPath,
        streamEncode: {
          begin: async (
            args: readonly string[],
          ): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => {
            const encoder: IFfmpegPipe = openFfmpegPipe(props.ffmpeg, args);
            return {
              writeFrame: ({ rgba }: IAutoMovieRenderDrawnVideoProps.IStreamFrame): Promise<void> =>
                encoder.write(rgba),
              end: async (): Promise<void> => {
                await encoder.finish();
              },
              abort: (): Promise<void> => encoder.abort(),
            };
          },
        },
      });
      if (!rendered.success) {
        for (const { reason } of rendered.errors) process.stderr.write(`${reason}\n`);
        return 1;
      }
      const result: (typeof rendered)["value"] = rendered.value;
      const output: string = path.join(folder, filename);
      await fs.rename(outputPath, output);
      process.stdout.write(
        `render draft: ${formatCount(result.frames.length, "frame")} into ${output}\nbackend ${session.backend}\n`,
      );
      return 0;
    } finally {
      await fs.rm(stage, { recursive: true, force: true });
    }
  } finally {
    await sessionHost.close();
  }
}

interface IRunRenderDraftProps {
  root: string;
  env: AutoMovieCliRenderTypes.RenderProps["env"];
  options: AutoMovieCliRenderTypes.Options & {
    draft: AutoMovieCliRenderTypes.IDraftRequest;
  };
  request: IAutoMovieCapturePlanRequest;
  data: unknown;
  ffmpeg: string;
  render: typeof AutoMovieRenderVideo.renderPreview;
}
