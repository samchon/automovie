import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieConstraintError,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type * as Render from "@automovie/render";

import { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { AutoMovieHostCaptureSession } from "../../capture/AutoMovieHostCaptureSession";
import { AutoMovieHostProduction } from "../../production/AutoMovieHostProduction";
import { describeCliFinding } from "../text/describeCliFinding";
import type { ICaptureCommandOptions } from "./ICaptureCommandOptions";
import { createCaptureTimingObserver } from "./createCaptureTimingObserver";
import { describeCaptureRecord } from "./describeCaptureRecord";
import { printCaptureRetainedFrames } from "./printCaptureRetainedFrames";
import { readCaptureHostOptions } from "./readCaptureHostOptions";

export async function runCaptureCommand(
  props: Pick<
    AutoMovieHostCapture.IInput,
    "root" | "env" | "expectedRecord" | "recorded" | "signal"
  > & { args: readonly string[]; write?: (text: string) => void },
): Promise<number> {
  const { root } = props;
  const write: (text: string) => void =
    props.write ??
    ((text: string): void => {
      process.stdout.write(text);
    });
  const observe: AutoMovieHostCaptureSession.Observer | undefined =
    props.env.AUTOMOVIE_CAPTURE_TIMING === "1"
      ? createCaptureTimingObserver(
          (text: string): void => {
            process.stderr.write(text);
          },
          (): number => performance.now(),
        )
      : undefined;
  const render: typeof Render = AutoMovieHostProduction.loadModule<
    typeof Render
  >(root, "@automovie/render");
  const options: ICaptureCommandOptions = readCaptureHostOptions(
    render.AutoMovieRenderCapture.readArguments(props.args),
  );
  // Both read modes answer from retained bytes or arithmetic, so neither
  // opens a browser, a decoder or the capture folder.
  if (options.retained !== null) {
    const { fromFrame, endFrame } = options.retained;
    const stop: number =
      options.limit === null
        ? endFrame
        : Math.min(endFrame, fromFrame + options.limit);
    return printCaptureRetainedFrames(
      write,
      await AutoMovieHostCapture.readRetainedFrames({
        ...options.retained,
        endFrame: stop,
        root,
        render,
      }),
      stop < endFrame ? stop : null,
    );
  }
  if (options.review !== null) {
    write(
      JSON.stringify(
        render.AutoMovieRenderCapture.planReviewFrames(options.review),
      ) + "\n",
    );
    return 0;
  }

  const source: AutoMovieHostCapture.IInput["source"] =
    options.file !== null
      ? { type: "video", file: options.file }
      : {
          type: "draw",
          module: options.module!,
          props: options.props ?? undefined,
          backend: options.backend,
          timeout: options.timeout,
          supersample: options.supersample,
          worldRoot: options.worldRoot ?? undefined,
          resume: options.resume,
        };
  const result: IAutoMovieResult<
    AutoMovieHostCapture.IOutput,
    | IAutoMovieCaptureAdmissionError
    | IAutoMovieConstraintError
    | IAutoMovieInspectionViewError
    | IAutoMovieVideoEncodingError,
    AutoMovieHostCapture.IOutput | null
  > = await AutoMovieHostCapture.capture({
    root,
    env: props.env,
    source,
    out: options.out ?? undefined,
    observe,
    expectedRecord: props.expectedRecord,
    recorded: props.recorded,
    signal: props.signal,
    request: render.AutoMovieRenderCapture.parsePlanRequest(options.request),
  });
  for (const warning of result.warnings ?? [])
    process.stderr.write(describeCliFinding(warning) + "\n");
  if (!result.success)
    for (const error of result.errors)
      process.stderr.write(describeCliFinding(error) + "\n");
  if (!result.value) return 1;
  const {
    record,
    folder,
    source: origin,
  }: AutoMovieHostCapture.IOutput = result.value;
  write(
    describeCaptureRecord({
      record,
      folder,
      backend:
        origin.type === "draw" ? origin.backend : "ffmpeg " + origin.ffmpeg,
      resumed: origin.type === "draw" ? (origin.reused ?? null) : null,
      sealed: origin.type === "draw" ? (origin.seal ?? null) : null,
    }).join("\n") + "\n",
  );
  return result.success && record.rows.every((row) => row.success) ? 0 : 1;
}
