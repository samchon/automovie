import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type * as Render from "@automovie/render";
import * as fs from "node:fs";
import * as path from "node:path";

import { AutoMovieCliPage } from "../page/AutoMovieCliPage";
import { splitPageHostOptions } from "../page/internal/splitPageHostOptions";
import { AutoMovieCliProduction } from "../production/AutoMovieCliProduction";
import { AutoMovieCliProductionPage } from "../production/AutoMovieCliProductionPage";
import type { AutoMovieCliInspectTypes } from "./AutoMovieCliInspectTypes";

/*
 * Highest TCP port.
 */
const PORTS: number = 65_535;

/** Public operations for the `automovie inspect` command and Inspector page. */
export namespace AutoMovieCliInspect {
  /**
   * Command options admitted by `readHostOptions`, written `--<name>`; every
   * other option is a key of the capture request grammar and becomes the
   * page's address.
   */
  export const OPTIONS: readonly string[] = ["module", "port", "props"];

  /** Separate Inspector host options from the page's request options. */
  export function readHostOptions(
    values: ReadonlyMap<string, string>,
  ): AutoMovieCliInspectTypes.HostOptions {
    const { taken, request }: ReturnType<typeof splitPageHostOptions> =
      splitPageHostOptions(values, AutoMovieCliInspect.OPTIONS, "Inspect");

    const module: string | undefined = taken.get("module");
    if (module === undefined)
      throw new Error(
        "Inspect needs --module <subject module>, the module whose subjects the page offers",
      );
    const text: string | undefined = taken.get("port");
    const port: number | null = text === undefined ? null : Number(text);
    if (
      port !== null &&
      (!Number.isSafeInteger(port) || port < 1 || port > PORTS)
    )
      throw new Error(
        `Inspect --port "${text}" is not a whole number from 1 to ${PORTS}`,
      );
    return { module, port, props: taken.get("props") ?? null, request };
  }

  /** Format request values as the Inspector URL's query in their given order. */
  export function formatUrl(
    base: string,
    values: readonly AutoMovieCliInspectTypes.QueryPair[],
  ): string {
    const query: string = new URLSearchParams(
      values.map(([key, value]: readonly [string, string]): [string, string] => [
        key,
        value,
      ]),
    ).toString();
    return query === "" ? base : `${base}?${query}`;
  }

  /** Run `automovie inspect`, printing its URL and serving until interrupted. */
  export async function inspect(
    props: AutoMovieCliInspectTypes.InspectProps,
  ): Promise<number> {
    const { root } = props;
    const render: typeof Render = AutoMovieCliProduction.loadModule<typeof Render>(
      root,
      "@automovie/render",
    );
    const options: AutoMovieCliInspectTypes.HostOptions = AutoMovieCliInspect.readHostOptions(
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

    const executable: string = path.join(
      __dirname,
      "..",
      "..",
      "..",
      "lib",
      "bin.js",
    );
    const launcher: readonly [string, ...string[]] = fs.existsSync(executable)
      ? [process.execPath, executable]
      : ["automovie"];

    // Vite's CommonJS entry warns once per load; the command loads it on purpose.
    process.env.VITE_CJS_IGNORE_WARNING = "true";
    const page: AutoMovieCliInspectTypes.ServedPage = await AutoMovieCliInspect.servePage({
      root,
      module: options.module,
      vite: AutoMovieCliProduction.loadModule(root, "vite"),
      port: options.port,
      props: data,
      captureCommand: [
        ...launcher,
        "capture",
        `--module=${options.module}`,
        ...(options.props === null ? [] : [`--props=${options.props}`]),
      ],
    });
    process.stdout.write(
      `inspect ${options.module}: ${AutoMovieCliInspect.formatUrl(page.url, render.AutoMovieRenderCapture.formatPlanRequest(request))}\nPress Ctrl+C to stop.\n`,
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

  /** Start the Inspector page and return its address and cleanup operation. */
  export async function servePage(
    props: AutoMovieCliInspectTypes.ServePageProps,
  ): Promise<AutoMovieCliInspectTypes.ServedPage> {
    const vite: IVite = props.vite as IVite;
    const page: ReturnType<typeof AutoMovieCliProductionPage.writeModulePage> =
      AutoMovieCliProductionPage.writeModulePage({
        root: props.root,
        module: props.module,
        kind: "inspect",
        title: "AutoMovie inspector",
        body: `<div id="root"></div>`,
        script: (specifier: string): string =>
          `import { AutoMovieViewerInspector } from "@automovie/viewer";\nimport { subjects } from ${JSON.stringify(specifier)};\n\nAutoMovieViewerInspector.mountPage({\n  root: document.getElementById("root"),\n  subjects: subjects(${JSON.stringify(props.props ?? null)}),\n  location: window.location,\n  history: window.history,\n  captureCommand: ${JSON.stringify(props.captureCommand)},\n});\n`,
      });
    try {
      const port: number = props.port ?? (await AutoMovieCliPage.findFreePort());
      const server: Awaited<ReturnType<IVite["createServer"]>> =
        await vite.createServer({
          ...AutoMovieCliProductionPage.planViteConfig(page),
          server: { host: "127.0.0.1", port, strictPort: true, open: false },
        });
      await server.listen();
      return {
        url: `http://127.0.0.1:${port}/`,
        close: async (): Promise<void> => {
          await server.close();
          page.remove();
        },
      };
    } catch (error) {
      page.remove();
      throw error;
    }
  }
}

/*
 * The part of the production's `vite` the inspector page calls, declared structurally so the command loads the production's own Vite at run time.
 */
interface IVite {
  createServer(config: object): Promise<IVite.ICreateServerResult>;
}

/** Named shapes of `IVite`. */
namespace IVite {
  export interface ICreateServerResult {
    listen(): Promise<unknown>;
    close(): Promise<void>;
  }
}
