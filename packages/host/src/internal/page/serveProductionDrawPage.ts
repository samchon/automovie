import type { IncomingMessage, ServerResponse } from "node:http";
import * as path from "node:path";

import type { AutoMovieHostPage } from "../../page/AutoMovieHostPage";
import type { AutoMovieHostProductionPage } from "../../production/AutoMovieHostProductionPage";
import type { IProductionPackage } from "../production/imports/IProductionPackage";
import { awaitProductionLoad } from "../production/imports/awaitProductionLoad";
import { createProductionSdkReader } from "../production/imports/createProductionSdkReader";
import { listProductionPackages } from "../production/imports/listProductionPackages";
import type { ISourcePositions } from "../source-position/ISourcePositions";
import { createPositionBundlePlugin } from "../source-position/createPositionBundlePlugin";
import { createPositionPagePlugin } from "../source-position/createPositionPagePlugin";
import { createSourcePositions } from "../source-position/createSourcePositions";
import type { IFrameBufferSlot } from "./IFrameBufferSlot";
import type { IFrameTransport } from "./IFrameTransport";
import type { ILinkedDrawProgram } from "./ILinkedDrawProgram";
import type { IPageArchiveMemory } from "./IPageArchiveMemory";
import type { IPageArchivePlugin } from "./IPageArchivePlugin";
import type { IViteClientEnvironment } from "./IViteClientEnvironment";
import type { IViteConfigLoader } from "./IViteConfigLoader";
import { createAssetPlugin } from "./createAssetPlugin";
import { createBundleInputPlugin } from "./createBundleInputPlugin";
import { createFootagePlugin } from "./createFootagePlugin";
import { createFrameTransport } from "./createFrameTransport";
import { createMotionTrackPlugin } from "./createMotionTrackPlugin";
import { createPageArchiveMemory } from "./createPageArchiveMemory";
import { createPageArchivePlugin } from "./createPageArchivePlugin";
import { createViteServer } from "./createViteServer";
import { findAvailableLoopbackPort } from "./findAvailableLoopbackPort";
import { findProductionViteConfig } from "./findProductionViteConfig";
import { isProductionLinked } from "./isProductionLinked";
import { planProductionPageViteConfig } from "./planProductionPageViteConfig";
import { settleProductionPageDependencies } from "./settleProductionPageDependencies";
import { writeLinkedDrawProgram } from "./writeLinkedDrawProgram";
import { writeProductionModulePage } from "./writeProductionModulePage";

/**
 * Serve a production draw page from the production's Vite dev server, with a
 * cleanup handle.
 *
 * Vite pre-bundles the page's dependencies once with esbuild and keeps them in
 * the page kind's cache until the lockfile, patches or configuration change
 * (Vite, "Dependency Pre-Bundling"), and serves the production's own modules
 * as they are requested. A production build of the same graph costs tens of
 * seconds on every capture and render. Hot module replacement and file
 * watching are off, so an edit made while a render draws never reloads its
 * page. Since the page cannot reload, the address is returned only after the
 * server has transformed the page's static graph and committed its
 * dependency bundles (`settleProductionPageDependencies`).
 *
 * A production that links a package to its sources gets its whole page as one
 * bundle, built again after an edit (`writeLinkedDrawProgram`).
 */
export async function serveProductionDrawPage(
  props: AutoMovieHostPage.IServeDrawPageInput,
  slot?: IFrameBufferSlot,
): Promise<AutoMovieHostPage.IServeDrawPageHandle> {
  const vite: IVite = props.vite as IVite;
  const configFile: string | false = await findProductionViteConfig(
    vite,
    props.root,
  );
  // Host-owned archive reuse: created with the server, released by the
  // returned handle's close or startup failure, never shared beyond this
  // invocation.
  const archives: IPageArchiveMemory | undefined =
    props.reuseArchives === true ? createPageArchiveMemory() : undefined;
  let linked: ILinkedDrawProgram | undefined;
  let bundled: readonly string[] | undefined;
  let page: AutoMovieHostProductionPage.IWrittenPage | undefined;
  let archivePlugin: IPageArchivePlugin | undefined;
  let server: IViteDevServer | undefined;
  let transport: IFrameTransport | undefined;
  let closing: Promise<void> | undefined;
  async function release(): Promise<void> {
    const errors: unknown[] = [];
    const run = async (step: () => unknown): Promise<void> => {
      try {
        await step();
      } catch (error) {
        errors.push(error);
      }
    };
    await run((): void => transport?.clear());
    await run((): Promise<void> | undefined => archivePlugin?.close());
    await run((): void => archives?.clear());
    await run((): Promise<void> | undefined => server?.close());
    await run((): void => page?.remove());
    await run((): void => linked?.remove());
    if (errors.length === 1) throw errors[0];
    if (errors.length > 1)
      throw new AggregateError(errors, "Page cleanup failed.", {
        cause: errors[0],
      });
  }
  function close(): Promise<void> {
    closing ??= release();
    return closing;
  }
  try {
    // The parts of this server share one reading of what is installed.
    const packages: readonly IProductionPackage[] = listProductionPackages(
      props.root,
    );
    const sdkIdentity: () => Promise<string> =
      props.sdkIdentity ?? createProductionSdkReader(props.root, "process");
    const positions: ISourcePositions = createSourcePositions(props.root);
    linked = isProductionLinked(packages)
      ? writeLinkedDrawProgram(props.root, props.module, writeDrawProgram)
      : undefined;
    page = writeProductionModulePage(
      {
        root: props.root,
        module: props.module,
        kind: "draw",
        title: "draw",
        body: "",
        script: (specifier: string): string =>
          linked === undefined
            ? writeDrawProgram(specifier)
            : `import ${JSON.stringify(linked.name)};\n`,
      },
      configFile,
    );
    const served: (() => void) | undefined = props.begin?.("vite-serve");
    const port: number = await findAvailableLoopbackPort();
    const frames: IFrameTransport = createFrameTransport(port, slot);
    transport = frames;
    const beginTrial = props.beginArchiveTrial?.bind(props);
    const archiver: IPageArchivePlugin = createPageArchivePlugin(props.root, port, {
      ...(beginTrial && { beginTrial }),
      modulePath: path.resolve(props.root, props.module),
      sdkIdentity,
      ...(archives === undefined ? {} : { archives }),
    });
    archivePlugin = archiver;
    const config: AutoMovieHostProductionPage.IViteConfig =
      planProductionPageViteConfig(page, packages);
    const program: ILinkedDrawProgram | undefined = linked;
    const options: object = {
      ...config,
      ...(program === undefined
        ? {}
        : {
            cacheDir: program.cacheDir,
            optimizeDeps: {
              ...config.optimizeDeps,
              include: [program.name],
              esbuildOptions: {
                plugins: [
                  createPositionBundlePlugin(positions),
                  createBundleInputPlugin((files): void => {
                    bundled = files;
                  }),
                ],
              },
            },
          }),
      plugins: [
        archiver,
        createFootagePlugin(props.root, port),
        createAssetPlugin(props.root, port),
        createMotionTrackPlugin(props.root, port, sdkIdentity, positions),
        createPositionPagePlugin(props.root, positions),
        {
          name: "automovie-frame-transport",
          configureServer(devServer: IViteServerMiddlewareHost): void {
            devServer.middlewares.use(
              "/__automovie/frame",
              frames.middleware,
            );
          },
        },
      ],
      server: {
        host: "127.0.0.1",
        port,
        strictPort: true,
        open: false,
        hmr: false,
        watch: null,
      },
    };
    server = await createViteServer(
      (): Promise<IViteDevServer> => vite.createServer(options),
      props.signal,
    );
    const client: IViteDevServerEnvironments["client"] | undefined =
      server.environments?.client;
    if (client === undefined)
      throw new Error(
        `The Vite server in ${props.root} has no client environment. Install the Vite version required by automovie's peer dependencies.`,
      );
    await server.listen();
    const entry: string = `/${page.entryScript}`;
    await awaitProductionLoad(
      props.signal,
      (): Promise<void> => settleProductionPageDependencies(client, entry),
    );
    // Vite tells nothing where it took the bundle of an earlier run.
    if (bundled !== undefined) linked?.keep(bundled);
    served?.();
    return {
      url: `http://127.0.0.1:${port}/${page.entry}`,
      frameTransport: frames.handle,
      close,
    };
  } catch (error) {
    try {
      await close();
    } catch (cleanup) {
      throw new AggregateError(
        [error, cleanup],
        "Page startup and cleanup failed.",
        { cause: error },
      );
    }
    throw error;
  }
}

/** Write the program that offers a module's subjects to the capture host. */
function writeDrawProgram(specifier: string): string {
  return `import { AutoMovieRenderDraw } from "@automovie/render";\nimport { subjects } from ${JSON.stringify(specifier)};\n\nAutoMovieRenderDraw.installAutoMovieDraw(subjects);\n`;
}

/** Structural Vite contract for loading the production's copy at runtime. */
interface IVite extends IViteConfigLoader {
  createServer(config: object): Promise<IViteDevServer>;
}

interface IViteDevServer {
  listen(): Promise<unknown>;
  close(): Promise<void>;
  environments?: IViteDevServerEnvironments;
}

interface IViteDevServerEnvironments {
  client: IViteClientEnvironment;
}

interface IViteServerMiddlewareHost {
  middlewares: IViteServerMiddlewares;
}

interface IViteServerMiddlewares {
  use(
    route: string,
    handler: (
      req: IncomingMessage,
      res: ServerResponse,
      next: () => void,
    ) => void,
  ): void;
}
