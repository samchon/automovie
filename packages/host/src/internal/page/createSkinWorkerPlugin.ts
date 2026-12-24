import type * as Esbuild from "esbuild";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequire } from "node:module";
import * as path from "node:path";
import type { Plugin } from "vite";

import { loadProductionEsbuild } from "./loadProductionEsbuild";

/**
 * Serve the program of the threads that `AutoMovieRenderSkinWorkers.browse`
 * starts.
 *
 * The program holds the skin solver alone, and takes it from the geometry that
 * the production's own render package uses, so a thread and its page solve
 * alike. It is built when a page asks for it, so a later page sees the sources
 * as they are then. Its text also names what the page keeps of the solved poses.
 */
export function createSkinWorkerPlugin(root: string, port: number): Plugin {
  let building: Promise<string> | undefined;
  return {
    name: "automovie-skin-worker",
    configureServer(server): void {
      server.middlewares.use(
        "/__automovie/skin-worker.js",
        (req: IncomingMessage, res: ServerResponse): void => {
          if (
            req.method !== "GET" ||
            req.headers.host !== `127.0.0.1:${port}` ||
            req.headers["sec-fetch-site"] !== "same-origin"
          ) {
            res.statusCode = 403;
            res.end();
            return;
          }
          res.setHeader("Cache-Control", "no-store");
          building ??= build().finally((): void => {
            building = undefined;
          });
          building
            .then((program: string): void => {
              res.setHeader("Content-Type", "text/javascript");
              res.end(program);
            })
            .catch((error: unknown): void => {
              // A thread that does not start tells its page no reason.
              console.error("skin worker:", error);
              res.statusCode = 500;
              res.end();
            });
        },
      );
    },
  };

  async function build(): Promise<string> {
    const esbuild: typeof Esbuild = loadProductionEsbuild(root);
    const render: string = createRequire(path.join(root, "package.json")).resolve(
      "@automovie/render/package.json",
    );
    const { outputFiles }: Esbuild.BuildResult<{ write: false }> = await esbuild.build(
      {
        stdin: { contents: PROGRAM, resolveDir: path.dirname(render) },
        bundle: true,
        write: false,
        platform: "browser",
        format: "esm",
        logLevel: "silent",
      },
    );
    return outputFiles[0]!.text;
  }
}

/** Join the solver to the thread's own channel. */
const PROGRAM: string = `import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

AutoMovieGeometrySkinKeys.serve({
  post: (message, moved) => self.postMessage(message, moved),
  listen: (receive) => {
    self.onmessage = (event) => receive(event.data);
  },
});
`;
