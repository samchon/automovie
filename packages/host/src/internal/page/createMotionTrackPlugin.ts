import {
  AutoMovieCompiler,
  type IAutoMovieCompilerBundle,
  type IAutoMovieCompilerStorage,
} from "@automovie/compiler";
import type * as Esbuild from "esbuild";
import { readFile, realpath } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequire } from "node:module";
import * as path from "node:path";
import type { Plugin } from "vite";

import { hashText } from "../file/hashText";
import { createProductionSdkReader } from "../production/imports/createProductionSdkReader";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { ISourcePositions } from "../source-position/ISourcePositions";
import { createPositionBundlePlugin } from "../source-position/createPositionBundlePlugin";
import { createSourcePositions } from "../source-position/createSourcePositions";
import type { IMotionArchive } from "./IMotionArchive";
import type { IPageArchiveTrimmer } from "./IPageArchiveTrimmer";
import { asksPreparation } from "./asksPreparation";
import { createCompilerStorage } from "./createCompilerStorage";
import { createPageArchiveTrimmer } from "./createPageArchiveTrimmer";
import { loadCompilerBundle } from "./loadCompilerBundle";
import { loadMotionArchive } from "./loadMotionArchive";
import { publishMotionArchive } from "./publishMotionArchive";
import { readPageArchiveLimit } from "./readPageArchiveLimit";
import { writeMotionPageModule } from "./writeMotionPageModule";

/**
 * Prepare the modules of a production that ask for it, so that the page downloads
 * their motion or any other plain value and never computes it. A module asks with
 * the directive `"use prepared"` at its top, wherever it lies, or by lying in a
 * folder named `motion-tracks`. Keep one current result per imported entry
 * until the Vite server closes.
 *
 * @param sdkIdentity Reads the present identity of the SDK at each import.
 */
export function createMotionTrackPlugin(
  root: string,
  port: number,
  sdkIdentity: () => Promise<string> = createProductionSdkReader(root, "process"),
): Plugin {
  const folder: string = path.resolve(root);
  const archives: Map<string, IMotionArchive> = new Map();
  const addresses: Map<string, readonly [number, string]> = new Map();
  const trimmer: IPageArchiveTrimmer = createPageArchiveTrimmer(root, readPageArchiveLimit(root));
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(root, trimmer);
  const sources: Map<string, string> = new Map();
  const positions: ISourcePositions = createSourcePositions(root);
  let compiler: AutoMovieCompiler | undefined;
  let active: IAutoMovieCompilerBundle | undefined;
  let inputs: string[] = [];
  let closed: boolean = false;
  let revision: number = 0;
  let pending: Promise<undefined> = Promise.resolve(undefined);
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
          res.setHeader("Content-Type", "application/octet-stream");
          res.setHeader("Cache-Control", "no-store");
          res.end(archive?.bytes);
        },
      );
    },
    async closeBundle(): Promise<void> {
      closed = true;
      await pending;
      compiler?.close();
      compiler = undefined;
      active = undefined;
      sources.clear();
      archives.clear();
      addresses.clear();
      await trimmer.close();
    },
    async load(id: string): Promise<string | null> {
      if (
        !/\.[cm]?tsx?$/u.test(id) ||
        !isProductionCheckPathWithin(folder, id) ||
        path.relative(folder, id).split(/[\\/]/u).includes("node_modules")
      )
        return null;
      const requested: number = ++revision;
      const entry: string = await realpath(id);
      if (
        !isProductionCheckPathWithin(await realpath(folder), entry) ||
        (path.basename(path.dirname(id)) !== "motion-tracks" &&
          !asksPreparation(await readFile(entry, "utf8")))
      )
        return null;
      if (closed) throw new Error("The motion server has closed");
      const previous: Promise<undefined> = pending;
      let release!: (value: undefined) => void;
      pending = new Promise<undefined>((resolve): void => {
        release = resolve;
      });
      await previous;
      try {
        if (closed) throw new Error("The motion server has closed");
        const newer: readonly [number, string] | undefined = addresses.get(entry);
        if (newer !== undefined && newer[0] > requested)
          return writeMotionPageModule(archives.get(newer[1])!);
        const esbuild: typeof Esbuild = loadProductionDependency(
          root,
          "esbuild",
        );
        const filename: string = createRequire(path.join(root, "package.json")).resolve("@automovie/compiler");
        let watched: string[] = inputs;
        const refreshed: Awaited<ReturnType<typeof AutoMovieCompiler.refresh>> =
          await AutoMovieCompiler.refresh(
            await sdkIdentity(),
            async (): Promise<Uint8Array> => {
              const output: Esbuild.BuildResult<{ write: false; metafile: true }> = await esbuild.build({
                absWorkingDir: root, entryPoints: [filename], bundle: true, write: false,
                platform: "node", format: "cjs", metafile: true, logLevel: "silent",
              });
              watched = Object.keys(output.metafile.inputs).map((
                file: string,
              ): string => path.resolve(root, file));
              return output.outputFiles[0]!.contents;
            },
            active,
          );
        if (!refreshed.success)
          throw new Error(JSON.stringify(refreshed.errors), { cause: refreshed.errors });
        const { bytes, compilerDigest }: IAutoMovieCompilerBundle = refreshed.value;
        if (bytes !== null) {
          const SDK: typeof AutoMovieCompiler = loadCompilerBundle(filename, bytes);
          const next: AutoMovieCompiler = new SDK({
            identity: (name: string): IAutoMovieCompilerStorage.IIdentity => ({
              productionDigest: sources.get(name)!,
              compilerDigest,
              runtime: process.version,
              platform: process.platform,
              architecture: process.arch,
            }),
          });
          compiler?.close();
          compiler = next;
        }
        if (compiler === undefined)
          throw new Error("The initial compiler bundle was not supplied");
        active = { ...refreshed.value, bytes: null };
        inputs = watched;
        for (const input of inputs) this.addWatchFile(input);
        const built: Esbuild.BuildResult<{ write: false; metafile: true }> =
          await esbuild.build({
            absWorkingDir: root,
            entryPoints: [entry],
            bundle: true,
            write: false,
            platform: "node",
            format: "cjs",
            metafile: true,
            logLevel: "silent",
            plugins: [createPositionBundlePlugin(positions)],
            logOverride: {
              "unsupported-dynamic-import": "error",
              "unsupported-require-call": "error",
            },
          });
        for (const input of Object.keys(built.metafile.inputs))
          this.addWatchFile(path.resolve(root, input));
        const bundle: string = built.outputFiles[0]!.text;
        sources.set(entry, hashText(JSON.stringify([entry, bundle])));
        const archive: IMotionArchive = await loadMotionArchive({
          compiler,
          program: JSON.stringify([active.compilerDigest, process.version, process.platform, process.arch]),
          storage,
          entry,
          bundle,
          held: archives,
        });
        const key: string = publishMotionArchive(
          archives,
          addresses,
          entry,
          requested,
          archive,
        );
        return writeMotionPageModule(archives.get(key)!);
      } finally {
        release(undefined);
      }
    },
  };
}
