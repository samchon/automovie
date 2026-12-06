import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type * as Render from "@automovie/render";
import * as fs from "node:fs";
import * as path from "node:path";
import type { AutoMovieCliInspectTypes } from "../../inspect/AutoMovieCliInspectTypes";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { formatInspectorUrl } from "./formatInspectorUrl";
import { readInspectHostOptions } from "./readInspectHostOptions";
import { serveInspectorPage } from "./serveInspectorPage";

/** Serve an Inspector session until the process is interrupted. */
export async function runInspectCommand(
  props: AutoMovieCliInspectTypes.InspectProps, inspectDirectory: string): Promise<number> {
  const { root } = props;
  const render: typeof Render = loadProductionDependency<typeof Render>(
    root,
    "@automovie/render",
  );
  const options: AutoMovieCliInspectTypes.HostOptions = readInspectHostOptions(
    render.AutoMovieRenderCapture.readArguments(props.args),
  );
  const request: IAutoMovieCapturePlanRequest =
    render.AutoMovieRenderCapture.parsePlanRequest(options.request);

  // The module's props, read before anything is served.
  let data: unknown = null;
  if (options.props !== null) {
    const file: string = path.resolve(root, options.props);
    try {
      data = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    } catch (error) {
      throw new Error(`Inspect --props ${file} is not a readable JSON file`, {
        cause: error,
      });
    }
  }

  const executable: string = path.resolve(inspectDirectory, "../../lib/bin.js");
  const launcher: readonly [string, ...string[]] = fs.existsSync(executable)
    ? [process.execPath, executable]
    : ["automovie"];

  // Vite's CommonJS entry warns once per load; the command loads it on purpose.
  process.env.VITE_CJS_IGNORE_WARNING = "true";
  const page: AutoMovieCliInspectTypes.ServedPage = await serveInspectorPage(
    {
      root,
      module: options.module,
      vite: loadProductionDependency(root, "vite"),
      port: options.port,
      props: data,
      captureCommand: [
        ...launcher,
        "capture",
        `--module=${options.module}`,
        ...(options.props === null ? [] : [`--props=${options.props}`]),
      ],
    },
  );
  process.stdout.write(
    `inspect ${options.module}: ${formatInspectorUrl(page.url,render.AutoMovieRenderCapture.formatPlanRequest(request))}\nPress Ctrl+C to stop.\n`,
  );

  // Serve until interrupted.
  await new Promise<undefined>((resolve: (value: undefined) => void): void => {
    function stop(): void {
      process.off("SIGINT", stop);
      process.off("SIGTERM", stop);
      resolve(undefined);
    }
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
  });
  await page.close();
  return 0;
}
