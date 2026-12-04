import * as path from "node:path";
import { promisify } from "node:util";
import { AutoMovieCliProductionPage } from "../../production/AutoMovieCliProductionPage";
import { planPageBuildOptions } from "./planPageBuildOptions";
import { AutoMovieCliPage } from "../../page/AutoMovieCliPage";

/** Build and serve a production draw page with a cleanup handle. */
export async function serveProductionDrawPage(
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

/**
 * The part of the production's `vite` the capture host calls, declared
 * structurally so the command loads the production's own Vite at run time.
 */
interface IVite {
  build(config: object): Promise<unknown>;
  preview(config: object): Promise<IVitePreviewResult>;
}

interface IVitePreviewResult {
  resolvedUrls: IVitePreviewResultResolvedUrls | null;
  httpServer: IVitePreviewResultHttpServer;
}

interface IVitePreviewResultResolvedUrls {
  local: string[];
}

interface IVitePreviewResultHttpServer {
  close(callback: (error?: Error) => void): void;
}
