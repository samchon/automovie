import type {
  AutoMovieRenderCapture,
  IAutoMovieRenderDrawActivity,
} from "@automovie/render";
import { assertRenderRequestKeys } from "./assertRenderRequestKeys";
import type {
  IAutoMovieDeliveryDecodeError,
  IAutoMovieVideoEncodingError,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
  IAutoMovieCapturePlanRequest,
} from "@automovie/interface";
import type { IRenderCommandOptions } from "./IRenderCommandOptions";
import type * as Render from "@automovie/render";
import { AutoMovieHostProduction } from "../../production/AutoMovieHostProduction";
import { AutoMovieHostRender } from "../../render/AutoMovieHostRender";

import { describeCliFinding } from "../text/describeCliFinding";
import { formatCount } from "../text/formatCount";
import { createRenderProgressObserver } from "./createRenderProgressObserver";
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
  const options: IRenderCommandOptions = readRenderOptions(
    render.AutoMovieRenderCapture.readArguments(props.args),
  );

  if (options.draft === undefined)
    assertRenderRequestKeys(options.request.keys());
  else {
    const keys: ReadonlySet<string> = new Set([
      "subject",
      "from",
      "to",
      "rate",
      "views",
      ...render.AutoMovieRenderInspectionKeys,
    ]);
    for (const key of options.request.keys())
      if (!keys.has(key))
        throw new Error(`Render --draft does not take --${key}`);
  }
  const request: IAutoMovieCapturePlanRequest =
    render.AutoMovieRenderCapture.parsePlanRequest(options.request);
  const requestedPasses: readonly string[] = options.request.has("passes")
    ? request.passes
    : [];
  const observe: (activity: IAutoMovieRenderDrawActivity) => void =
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
      options: { ...options, request, passes: requestedPasses },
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
    for (const error of written.errors)
      process.stderr.write(`${describeCliFinding(error)}\n`);
    if (written.value !== null)
      process.stderr.write(`${written.value.report}\n`);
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
