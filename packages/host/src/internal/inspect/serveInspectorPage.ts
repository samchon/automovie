import * as path from "node:path";

import type { AutoMovieHostInspect } from "../../inspect/AutoMovieHostInspect";
import type { AutoMovieHostProductionPage } from "../../production/AutoMovieHostProductionPage";
import type { IPageArchivePlugin } from "../page/IPageArchivePlugin";
import type { IViteConfigLoader } from "../page/IViteConfigLoader";
import { createAssetPlugin } from "../page/createAssetPlugin";
import { createFootagePlugin } from "../page/createFootagePlugin";
import { createMotionTrackPlugin } from "../page/createMotionTrackPlugin";
import { createPageArchivePlugin } from "../page/createPageArchivePlugin";
import { createViteServer } from "../page/createViteServer";
import { findAvailableLoopbackPort } from "../page/findAvailableLoopbackPort";
import { findProductionViteConfig } from "../page/findProductionViteConfig";
import { formatPageFileBase } from "../page/formatPageFileBase";
import { planProductionPageViteConfig } from "../page/planProductionPageViteConfig";
import { writeProductionModulePage } from "../page/writeProductionModulePage";
import { createProductionSdkReader } from "../production/imports/createProductionSdkReader";
import type { ISourcePositions } from "../source-position/ISourcePositions";
import { createPositionPagePlugin } from "../source-position/createPositionPagePlugin";
import { createSourcePositions } from "../source-position/createSourcePositions";

/** Start the production inspector and return its cleanup handle. */
export async function serveInspectorPage(
  props: AutoMovieHostInspect.IServePageProps,
): Promise<AutoMovieHostInspect.IServedPage> {
  const vite: IVite = props.vite as IVite;
  const configFile: string | false = await findProductionViteConfig(
    vite,
    props.root,
  );
  const page: AutoMovieHostProductionPage.IWrittenPage =
    writeProductionModulePage({
      root: props.root,
      module: props.module,
      kind: "inspect",
      title: "AutoMovie inspector",
      body: `<div id="root"></div>`,
      script: (specifier: string): string =>
        `import { AutoMovieViewerInspector } from "@automovie/viewer";\nimport { subjects } from ${JSON.stringify(specifier)};\n\nAutoMovieViewerInspector.mountPage({\n  root: document.getElementById("root"),\n  subjects: subjects(${JSON.stringify(props.props ?? null)}),\n  location: window.location,\n  history: window.history,\n  captureCommand: ${props.captureCommand === undefined ? "undefined" : `AutoMovieViewerInspector.offerCommand(${JSON.stringify(props.captureCommand)}, ${JSON.stringify(props.captureShell)})`},\n  readSound: AutoMovieViewerInspector.createSoundReader(window.location.origin + ${JSON.stringify(formatPageFileBase(path.resolve(props.root)))}),\n});\n`,
    }, configFile);
  let archivePlugin: IPageArchivePlugin | undefined;
  let server: IViteCreateServerResult | undefined;
  let closing: Promise<void> | undefined;
  async function release(): Promise<void> {
    try {
      await archivePlugin?.close();
    } finally {
      try {
        await server?.close();
      } finally {
        page.remove();
      }
    }
  }
  function close(): Promise<void> {
    closing ??= release();
    return closing;
  }
  try {
    const port: number = props.port ?? (await findAvailableLoopbackPort());
    const sdkIdentity = createProductionSdkReader(props.root, "process");
    const positions: ISourcePositions = createSourcePositions(props.root);
    const beginTrial = props.beginArchiveTrial?.bind(props);
    const archives: IPageArchivePlugin = createPageArchivePlugin(props.root, port, {
      ...(beginTrial && { beginTrial }),
      sdkIdentity,
      modulePath: path.resolve(props.root, props.module),
    });
    archivePlugin = archives;
    server = await createViteServer(
      (): Promise<IViteCreateServerResult> =>
        vite.createServer({
          ...planProductionPageViteConfig(page),
          plugins: [
            // The inspector is a long-lived dev server where out-of-band disk
            // deletions, truncations or external rebuilds must take effect
            // immediately; keep disk authoritative instead of caching in RAM.
            archives,
            createFootagePlugin(props.root, port),
            createAssetPlugin(props.root, port),
            createMotionTrackPlugin(props.root, port, sdkIdentity, positions),
            createPositionPagePlugin(props.root, positions),
          ],
          server: { host: "127.0.0.1", port, strictPort: true, open: false },
        }),
      props.signal,
    );
    await server.listen();
    return {
      url: `http://127.0.0.1:${port}/${page.entry}`,
      close,
    };
  } catch (error) {
    try {
      await close();
    } catch (cleanup) {
      throw new AggregateError(
        [error, cleanup],
        "Page startup and cleanup failed.",
      );
    }
    throw error;
  }
}

/**
 * The part of the production's `vite` the inspector page calls, declared structurally so the command loads the production's own Vite at run time.
 */
interface IVite extends IViteConfigLoader {
  createServer(config: object): Promise<IViteCreateServerResult>;
}

interface IViteCreateServerResult {
  listen(): Promise<unknown>;
  close(): Promise<void>;
}
