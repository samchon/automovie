import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type * as Render from "@automovie/render";

import { AutoMovieHostInspect } from "../../inspect/AutoMovieHostInspect";
import { AutoMovieHostProduction } from "../../production/AutoMovieHostProduction";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import type { IInspectCommandOptions } from "./IInspectCommandOptions";
import { planInspectCaptureCommand } from "./planInspectCaptureCommand";
import { readInspectHostOptions } from "./readInspectHostOptions";
import { readInspectProps } from "./readInspectProps";
import { readTerminalShell } from "./readTerminalShell";

/** Serve an inspector session until the process is interrupted. */
export async function runInspectCommand(
  props: IHostCommandContext,
): Promise<number> {
  const { root }: IHostCommandContext = props;
  const render: typeof Render = AutoMovieHostProduction.loadModule<
    typeof Render
  >(root, "@automovie/render");
  const options: IInspectCommandOptions = readInspectHostOptions(
    render.AutoMovieRenderCapture.readArguments(props.args),
  );
  const request: IAutoMovieCapturePlanRequest =
    render.AutoMovieRenderCapture.parsePlanRequest(options.request);

  // The module's props, read before anything is served.
  const data: unknown = readInspectProps(root, options.props);

  const page: AutoMovieHostInspect.IServedPage =
    await AutoMovieHostInspect.servePage({
      root,
      module: options.module,
      vite: AutoMovieHostProduction.loadModule(root, "vite"),
      port: options.port,
      props: data,
      captureCommand: planInspectCaptureCommand({
        executable: props.executable,
        module: options.module,
        props: options.props,
      }),
      captureShell: readTerminalShell(process.env, process.platform),
    });
  const address: string =
    render.AutoMovieRenderCapture.formatPlanAddress(request);
  process.stdout.write(
    `inspect ${options.module}: ${page.url}${address && `?${address}`}\nPress Ctrl+C to stop.\n`,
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
