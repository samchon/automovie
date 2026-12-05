import type * as Render from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import type * as Playwright from "playwright-core";
import { AutoMovieCliProduction } from "../../production/AutoMovieCliProduction";
import type { AutoMovieCliReviewTypes } from "../../review/AutoMovieCliReviewTypes";
import { AutoMovieCliReview } from "../../review/AutoMovieCliReview";

/** Dispatch the requested production review operation. */
export async function runReviewCommand(
  props: AutoMovieCliReviewTypes.ReviewProps,
): Promise<number> {
  /**
   * Run `automovie review` in a production, recording Inspector playback or
   * marking and reopening a file-bound observation.
   *
   * Options are read by `readCaptureArguments` and admitted by
   * `AutoMovieCliReview.readOptions`. The recording is
   * `AutoMovieCliReview.recordPlayback` with
   * the production's `playwright-core`; it and `playback.json`, holding the time
   * readings and the page's script errors, go into `--out` or
   * `media/automovie/review`. It prints the video and the number of errors and
   * resolves to 1 when the page reported a script error. File mode delegates to
   * the published-file review host and resolves to 0 after the mark or replay
   * succeeds.
   */
  const { root } = props;
  const render: typeof Render = AutoMovieCliProduction.loadModule<typeof Render>(
    root,
    "@automovie/render",
  );
  const options: ReturnType<typeof AutoMovieCliReview.readOptions> = AutoMovieCliReview.readOptions(
    render.AutoMovieRenderCapture.readArguments(props.args),
  );
  switch (options.type) {
    case "create":
    case "rebind":
    case "replay":
      await AutoMovieCliReview.reviewFile({ options, root, env: props.env });
      return 0;
    case "inspector":
      return reviewInspector(options, root, props.env);
  }
}

async function reviewInspector(
  options: AutoMovieCliReviewTypes.IInspectorOperation,
  root: string,
  env: AutoMovieCliReviewTypes.ReviewProps["env"],
): Promise<number> {
  const out: string = path.resolve(
    root,
    options.out ?? path.join("media", "automovie", "review"),
  );
  const recorded: Awaited<ReturnType<typeof AutoMovieCliReview.recordPlayback>> =
    await AutoMovieCliReview.recordPlayback({
      chromium: AutoMovieCliProduction.loadModule<typeof Playwright>(root, "playwright-core")
        .chromium,
      url: options.url,
      seconds: options.seconds,
      out,
      env,
    });
  await fs.writeFile(
    path.join(out, "playback.json"),
    JSON.stringify(recorded, null, 2),
  );
  process.stdout.write(
    `review: ${recorded.video}\n${recorded.errors.length} page errors\n`,
  );
  return recorded.errors.length === 0 ? 0 : 1;
}
