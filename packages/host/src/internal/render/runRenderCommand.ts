import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieDeliveryDecodeError,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { AutoMovieHostProduction } from "../../production/AutoMovieHostProduction";
import { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { parseJsonFile } from "../file/parseJsonFile";
import { describeCliFinding } from "../text/describeCliFinding";
import { formatCount } from "../text/formatCount";
import type { IRenderCommandOptions } from "./IRenderCommandOptions";
import { createRenderProgressObserver } from "./createRenderProgressObserver";
import { describeRenderFailure } from "./describeRenderFailure";
import { readRenderOptions } from "./readRenderOptions";

export async function runRenderCommand(
  props: Pick<AutoMovieHostRender.IRenderProps, "root" | "env"> & {
    args: readonly string[];
  },
): Promise<number> {
  const render: typeof Render = AutoMovieHostProduction.loadModule(
    props.root,
    "@automovie/render",
  );
  const { landmarks, ...options }: IRenderCommandOptions = readRenderOptions(
    render.AutoMovieRenderCapture.readArguments(props.args),
    render.AutoMovieRenderInspectionKeys,
  );
  const request: IAutoMovieCapturePlanRequest =
    render.AutoMovieRenderCapture.parsePlanRequest(options.request);
  const requestedPasses: readonly string[] = options.request.has("passes")
    ? request.passes
    : [];
  if (
    (options.request.has("pose") || landmarks !== undefined) &&
    options.draft === undefined &&
    !requestedPasses.includes("pose")
  )
    throw new Error(
      "Render --pose and --landmarks state what the pose pass draws and need --passes with pose",
    );
  const observe: (activity: Render.IAutoMovieRenderDrawActivity) => void =
    createRenderProgressObserver(
      (text: string): void => {
        process.stderr.write(text);
      },
      (): number => performance.now(),
    );

  const outcome: AutoMovieHostRender.IRenderResult =
    await AutoMovieHostRender.render({
      root: props.root,
      env: props.env,
      options: {
        ...options,
        request,
        passes: requestedPasses,
        ...(request.inspection.settings.pose === undefined
          ? {}
          : { pose: request.inspection.settings.pose }),
        ...(landmarks === undefined
          ? {}
          : { landmarks: await readLandmarks(props.root, landmarks) }),
      },
      observe,
    });
  if (outcome.type === "draft") {
    const draft: IAutoMovieResult<
      AutoMovieHostRender.IDraftOutput,
      IAutoMovieInspectionViewError | IAutoMovieVideoEncodingError,
      null
    > = outcome.result;
    for (const warning of draft.warnings ?? [])
      process.stderr.write(`${describeCliFinding(warning)}\n`);
    if (!draft.success) {
      for (const error of draft.errors)
        process.stderr.write(`${describeCliFinding(error)}\n`);
      return 1;
    }
    process.stdout.write(
      `render draft: ${formatCount(draft.value.frames, "frame")} into ${draft.value.output}\nbackend ${draft.value.backend}\n`,
    );
    return 0;
  }

  const written: IAutoMovieResult<
    AutoMovieHostRender.IRenderVideoResult,
    IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
    AutoMovieHostRender.IRenderFailureOutput | null
  > = outcome.result;
  for (const warning of written.warnings ?? [])
    process.stderr.write(`${describeCliFinding(warning)}\n`);
  if (!written.success) {
    process.stderr.write(
      describeRenderFailure(written.errors, written.value?.report ?? null),
    );
    return 1;
  }
  const result: AutoMovieHostRender.IRenderVideoResult = written.value;
  process.stdout.write(
    `render: ${formatCount(result.frames, "frame")} into ${result.video}\nbackend ${result.backend}\n${result.report}\n` +
      (result.controls === null
        ? ""
        : `controls ${outcome.passes.join(",")} in ${result.controls}\n`),
  );
  return 0;
}

/** Read the list of bound points. The renderer checks each point it draws. */
async function readLandmarks(
  root: string,
  file: string,
): Promise<readonly IAutoMovieWholeBodyLandmark[]> {
  const value: unknown = parseJsonFile(
    await fs.readFile(path.resolve(root, file), "utf8"),
    file,
  );
  if (!Array.isArray(value))
    throw new Error(`Render --landmarks ${file} holds no list of points`);
  return value;
}
