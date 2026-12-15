import type * as Esbuild from "esbuild";
import type { BuildResult } from "esbuild";
import { realpath } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { availableParallelism } from "node:os";
import * as path from "node:path";
import type { Plugin } from "vite";

import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { IMotionArchive } from "./IMotionArchive";
import { loadMotionArchive } from "./loadMotionArchive";
import { publishMotionArchive } from "./publishMotionArchive";

/**
 * Prepare independent modules in a production's motion-tracks directories.
 * Keep one current result per imported entry until the Vite server closes.
 */
export function createMotionTrackPlugin(root: string, port: number): Plugin {
  const folder: string = path.resolve(root, "src");
  const archives: Map<string, IMotionArchive> = new Map();
  const addresses: Map<string, readonly [number, string]> = new Map();
  let revision: number = 0;
  const pending: (() => void)[] = [];
  let slots: number = availableParallelism();
  return {
    name: "automovie-motion-tracks",
    enforce: "pre",
    configureServer(server): void {
      server.middlewares.use(
        "/__automovie/motion",
        (req: IncomingMessage, res: ServerResponse): void => {
          const key: string = (req.url ?? "").slice(1);
          if (
            req.method !== "GET" ||
            req.headers.host !== `127.0.0.1:${port}` ||
            req.headers["sec-fetch-site"] !== "same-origin" ||
            !/^[a-f0-9]{64}$/u.test(key)
          ) {
            res.statusCode = 403;
            res.end();
            return;
          }
          const archive: IMotionArchive | undefined = archives.get(key);
          res.statusCode = archive === undefined ? 404 : 200;
          if (archive !== undefined)
            res.setHeader("X-AutoMovie-Cache", archive.cache);
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.end(archive?.bytes);
        },
      );
    },
    async load(id: string): Promise<string | null> {
      if (
        !id.endsWith(".ts") ||
        path.basename(path.dirname(id)) !== "motion-tracks" ||
        !isProductionCheckPathWithin(folder, id)
      )
        return null;
      const requested: number = ++revision;
      const entry: string = await realpath(id);
      if (!isProductionCheckPathWithin(await realpath(folder), entry))
        return null;
      if (slots === 0)
        await new Promise<undefined>((resolve): void => {
          pending.push((): void => resolve(undefined));
        });
      else slots--;
      try {
        const esbuild: typeof Esbuild = loadProductionDependency(
          root,
          "esbuild",
        );
        const built: BuildResult<{ write: false; metafile: true }> =
          await esbuild.build({
            absWorkingDir: root,
            entryPoints: [entry],
            bundle: true,
            write: false,
            platform: "node",
            format: "cjs",
            metafile: true,
            logLevel: "silent",
            logOverride: {
              "unsupported-dynamic-import": "error",
              "unsupported-require-call": "error",
            },
          });
        for (const input of Object.keys(built.metafile.inputs))
          this.addWatchFile(path.resolve(root, input));
        const archive: IMotionArchive = await loadMotionArchive(
          root,
          built.outputFiles[0]!.text,
        );
        const key: string = publishMotionArchive(
          archives,
          addresses,
          entry,
          requested,
          archive,
        );
        return `const response = await fetch("/__automovie/motion/${key}");
if (!response.ok) throw new Error("Motion archive failed: " + response.status);
export default await response.json();`;
      } finally {
        const next: (() => void) | undefined = pending.shift();
        if (next === undefined) slots++;
        else next();
      }
    },
  };
}
