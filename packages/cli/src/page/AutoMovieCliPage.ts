import * as net from "node:net";
import * as path from "node:path";
import { promisify } from "node:util";

import { AutoMovieCliProductionPage } from "../production/AutoMovieCliProductionPage";
import { planPageBuildOptions } from "../production/internal/planPageBuildOptions";

/** Public page-serving operations for the CLI. */
export namespace AutoMovieCliPage {
  /**
   * Find a port the operating system reports free on 127.0.0.1 at the moment
   * of asking. The server listens with strictPort, so a race fails at startup.
   */
  export function findFreePort(): Promise<number> {
    return new Promise<number>(
      (resolve: (port: number) => void, reject: (error: Error) => void): void => {
        const server: net.Server = net.createServer();
        server.once("error", reject);
        server.listen(0, "127.0.0.1", (): void => {
          const address: net.AddressInfo = server.address() as net.AddressInfo;
          server.close((): void => resolve(address.port));
        });
      },
    );
  }

  /** Input for serving a subject draw page. */
  export interface IServeDrawPageInput {
    /** The production's root folder. */
    root: string;

    /** Path of the subject module, relative to `root` or absolute. */
    module: string;

    /** The production's `vite`. */
    vite: unknown;

    /**
     * Start an observed Vite stage and return its successful completion callback.
     * Both callbacks must return normally.
     */
    begin?: (stage: "vite-build" | "vite-preview") => (() => void) | undefined;
  }

  /** Handle returned by the served subject draw page. */
  export interface IServeDrawPageHandle {
    /** Address of the draw page. */
    url: string;

    /** Stop the server and delete the build. */
    close: () => Promise<void>;
  }

  /**
   * Build a draw-only page for a subject module with the production's Vite, serve
   * it with `vite preview`, and return its address and the call that stops the
   * server and deletes the build.
   *
   * The page is generated in a scratch folder under
   * `<root>/node_modules/.cache/automovie/`: an `index.html` with no interface
   * and a script that calls `AutoMovieRenderDraw.installAutoMovieDraw` with the module's `subjects`
   * export. The build takes `planModulePageViteConfig`, the one
   * configuration both page hosts share: the production's Vite config file when
   * it has one and its `public` folder as its public files, with the generated
   * page as the only input, so a subject loads the assets and plugins the
   * production's own page does. The build applies the bundling
   * `automovie build` applies to the production's page: target ES2022 and
   * every CommonJS module wrapped (`strictRequires`), which the published
   * SDK's require cycles need; the production's config needs no AutoMovie
   * setting.
   * The preview listens on 127.0.0.1 at a free port with `strictPort`, so it
   * never moves to another server's port.
   *
   * It rejects when the module does not exist, naming it, and when the build or
   * the server fails, after deleting the scratch folder.
   */
  export async function serveDrawPage(
    props: AutoMovieCliPage.IServeDrawPageInput,
  ): Promise<AutoMovieCliPage.IServeDrawPageHandle> {
    const vite: IVite = props.vite as IVite;

    // The generated page, in a scratch folder of this process.
    const page: ReturnType<typeof AutoMovieCliProductionPage.writeModulePage> =
      AutoMovieCliProductionPage.writeModulePage({
        root: props.root,
        module: props.module,
        kind: "draw",
        title: "draw",
        body: "",
        script: (specifier: string): string =>
          `import { AutoMovieRenderDraw } from "@automovie/render";\nimport { subjects } from ${JSON.stringify(specifier)};\n\nAutoMovieRenderDraw.installAutoMovieDraw(subjects);\n`,
      });
    const scratch: string = page.folder;
    const remove: () => void = page.remove;

    try {
      // The production's configuration, with the generated page as the only input.
      const outDir: string = path.join(scratch, "dist");
      const built: (() => void) | undefined = props.begin?.("vite-build");
      await vite.build({
        ...AutoMovieCliProductionPage.planViteConfig(page),
        base: "./",
        build: {
          outDir,
          emptyOutDir: true,
          ...planPageBuildOptions(),
          reportCompressedSize: false,
          chunkSizeWarningLimit: Number.MAX_SAFE_INTEGER,
          rollupOptions: { input: path.join(scratch, "index.html") },
        },
      });
      built?.();

      const served: (() => void) | undefined = props.begin?.("vite-preview");
      const port: number = await AutoMovieCliPage.findFreePort();
      const server: Awaited<ReturnType<IVite["preview"]>> = await vite.preview({
        root: scratch,
        configFile: false,
        base: "./",
        logLevel: "warn",
        clearScreen: false,
        build: { outDir },
        preview: { host: "127.0.0.1", port, strictPort: true, open: false },
      });
      served?.();
      return {
        url: `http://127.0.0.1:${port}/index.html`,
        close: async (): Promise<void> => {
          await promisify((done: (error?: Error) => void): void =>
            server.httpServer.close(done),
          )();
          remove();
        },
      };
    } catch (error) {
      remove();
      throw error;
    }
  }
}

/*
 * The part of the production's `vite` the capture host calls, declared
 * structurally so the command loads the production's own Vite at run time.
 */
interface IVite {
  build(config: object): Promise<unknown>;
  preview(config: object): Promise<IVite.IPreviewResult>;
}

/** Named shapes of `IVite`. */
namespace IVite {
  export interface IPreviewResult {
    resolvedUrls: IVite.IPreviewResultResolvedUrls | null;
    httpServer: IVite.IPreviewResultHttpServer;
  }

  export interface IPreviewResultResolvedUrls {
    local: string[];
  }

  export interface IPreviewResultHttpServer {
    close(callback: (error?: Error) => void): void;
  }
}
