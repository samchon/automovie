import type * as Render from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { AutoMovieHostProduction } from "../../production/AutoMovieHostProduction";
import { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { formatCount } from "../text/formatCount";
import { readReviewOptions } from "./readReviewOptions";

/**
 * Run `automovie review` in a production, recording a page's playback or
 * marking and reopening a file-bound observation.
 *
 * Options are read by the production's `AutoMovieRenderCapture.readArguments`
 * and admitted by `readReviewOptions`. Inspector mode records with
 * `recordReviewPlayback` and the production's `playwright-core`; the video and
 * `playback.json`, holding the video's path, every shown frame and the page's
 * script errors, go into `--out` or the layout's folder of reviews, and the command
 * prints the video and the number of errors. File mode creates, rebinds or
 * replays a mark with `reviewPublishedFile`.
 *
 * @param props The production folder, the command's arguments, the environment
 *   and the signal that stops it before it writes.
 * @returns 1 when the recorded page reported a script error, else 0; a file
 *   mark or replay resolves to 0 once it succeeds.
 */
export async function runReviewCommand(props: IReviewCommand): Promise<number> {
  const { root }: IReviewCommand = props;
  const render: typeof Render = AutoMovieHostProduction.loadModule<
    typeof Render
  >(root, "@automovie/render");
  const options: AutoMovieHostReview.IOptions = readReviewOptions(
    render.AutoMovieRenderCapture.readArguments(props.args),
  );
  switch (options.type) {
    case "create":
    case "rebind":
    case "replay":
      await AutoMovieHostReview.reviewFile({
        options,
        root,
        env: props.env,
        signal: props.signal,
      });
      return 0;
    case "inspector":
      return reviewInspector(options, props);
  }
}

async function reviewInspector(
  options: AutoMovieHostReview.IInspectorOperation,
  { root, env, signal }: IReviewCommand,
): Promise<number> {
  const out: string = path.resolve(
    root,
    options.out ?? readProductionLayout(root).reviews,
  );
  const recorded: AutoMovieHostReview.IPlaybackRecord =
    await AutoMovieHostReview.recordPlayback({
      chromium: AutoMovieHostProduction.loadModule<{
        chromium: AutoMovieHostReview.IPlaybackProps["chromium"];
      }>(root, "playwright-core").chromium,
      url: options.url,
      seconds: options.seconds,
      ...(options.timeout === undefined ? {} : { timeout: options.timeout }),
      out,
      env,
      signal,
    });
  await fs.writeFile(
    path.join(out, "playback.json"),
    JSON.stringify(recorded, null, 2),
  );
  process.stdout.write(
    `review: ${recorded.video}\n${formatCount(recorded.errors.length, "page error")}\n`,
  );
  return recorded.errors.length === 0 ? 0 : 1;
}

interface IReviewCommand {
  root: string;
  args: readonly string[];
  env: Readonly<Record<string, string | undefined>>;
  signal?: AbortSignal;
}
