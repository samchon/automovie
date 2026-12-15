import * as path from "node:path";

import type { AutoMovieCliInspectTypes } from "../../inspect/AutoMovieCliInspectTypes";
import type { IHumanSkinMemoryStore } from "../page/IHumanSkinMemoryStore";
import { createHumanSkinCachePlugin } from "../page/createHumanSkinCachePlugin";
import { createHumanSkinMemoryStore } from "../page/createHumanSkinMemoryStore";
import { createMotionTrackPlugin } from "../page/createMotionTrackPlugin";
import { findAvailableLoopbackPort } from "../page/findAvailableLoopbackPort";
import { planProductionPageViteConfig } from "../page/planProductionPageViteConfig";
import { writeProductionModulePage } from "../page/writeProductionModulePage";

/** Start the production inspector and return its cleanup handle. */
export async function serveInspectorPage(
  props: AutoMovieCliInspectTypes.ServePageProps,
): Promise<AutoMovieCliInspectTypes.ServedPage> {
  const vite: IVite = props.vite as IVite;
  const page: ReturnType<typeof writeProductionModulePage> =
    writeProductionModulePage({
      root: props.root,
      module: props.module,
      kind: "inspect",
      title: "AutoMovie inspector",
      body: `<div id="root"></div>`,
      script: (specifier: string): string =>
        `import { AutoMovieViewerInspector } from "@automovie/viewer";\nimport { subjects } from ${JSON.stringify(specifier)};\n\nAutoMovieViewerInspector.mountPage({\n  root: document.getElementById("root"),\n  subjects: subjects(${JSON.stringify(props.props ?? null)}),\n  location: window.location,\n  history: window.history,\n  captureCommand: ${JSON.stringify(props.captureCommand)},\n});\n`,
    });
  const skinArchives: IHumanSkinMemoryStore = createHumanSkinMemoryStore();
  try {
    const port: number = props.port ?? (await findAvailableLoopbackPort());
    const server: Awaited<ReturnType<IVite["createServer"]>> =
      await vite.createServer({
        ...planProductionPageViteConfig(page),
        plugins: [
          createHumanSkinCachePlugin(props.root, port, {
            skinArchives,
            modulePath: path.resolve(props.root, props.module),
          }),
          createMotionTrackPlugin(props.root, port),
        ],
        server: { host: "127.0.0.1", port, strictPort: true, open: false },
      });
    try {
      await server.listen();
    } catch (error) {
      // The server already watches the production root; a failed listen
      // leaves that watcher, and the process, running until it is closed.
      await server.close();
      throw error;
    }
    return {
      url: `http://127.0.0.1:${port}/${page.entry}`,
      close: async (): Promise<void> => {
        skinArchives.clear();
        await server.close();
        page.remove();
      },
    };
  } catch (error) {
    skinArchives.clear();
    page.remove();
    throw error;
  }
}

/**
 * The part of the production's `vite` the inspector page calls, declared structurally so the command loads the production's own Vite at run time.
 */
interface IVite {
  createServer(config: object): Promise<IViteCreateServerResult>;
}

interface IViteCreateServerResult {
  listen(): Promise<unknown>;
  close(): Promise<void>;
}
