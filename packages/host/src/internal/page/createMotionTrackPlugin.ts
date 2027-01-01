import type { IAutoMovieCompilerStorage } from "@automovie/compiler";
import type * as Esbuild from "esbuild";
import { readFileSync } from "node:fs";
import { open, realpath } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import * as path from "node:path";
import type { Plugin } from "vite";

import { hashText } from "../file/hashText";
import { createProductionSdkReader } from "../production/imports/createProductionSdkReader";
import { isProductionCheckPathWithin } from "../production/imports/isProductionCheckPathWithin";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { ISourcePositions } from "../source-position/ISourcePositions";
import { createPositionBundlePlugin } from "../source-position/createPositionBundlePlugin";
import { createSourcePositions } from "../source-position/createSourcePositions";
import type { IMotionArchive } from "./IMotionArchive";
import type { IMotionCompiler } from "./IMotionCompiler";
import type { IPageArchiveTrimmer } from "./IPageArchiveTrimmer";
import { asksPreparation } from "./asksPreparation";
import { createBundleInputPlugin } from "./createBundleInputPlugin";
import { createCompilerStorage } from "./createCompilerStorage";
import { createMotionCompiler } from "./createMotionCompiler";
import { createPageArchiveTrimmer } from "./createPageArchiveTrimmer";
import { keepBundledRecord } from "./keepBundledRecord";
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
 * @param positions Writes the positions, which the page of the server shares.
 */
export function createMotionTrackPlugin(
  root: string,
  port: number,
  sdkIdentity: () => Promise<string> = createProductionSdkReader(
    root,
    "process",
  ),
  positions: ISourcePositions = createSourcePositions(root),
): Plugin {
  const folder: string = path.resolve(root);
  const archives: Map<string, IMotionArchive> = new Map();
  const owners: Map<string, number> = new Map();
  const addresses: Map<string, readonly [number, string]> = new Map();
  const trimmer: IPageArchiveTrimmer = createPageArchiveTrimmer(
    root,
    readPageArchiveLimit(root),
  );
  const storage: IAutoMovieCompilerStorage = createCompilerStorage(
    root,
    trimmer,
  );
  const sources: Map<string, string> = new Map();
  const staged: Parameters<typeof loadMotionArchive>[0]["staged"] = new Map();
  const compiler: IMotionCompiler = createMotionCompiler({
    root,
    sdkIdentity,
    storage,
    production: (entry: string): string => sources.get(entry)!,
  });
  let realRoot: Promise<string> | undefined;
  let esbuildModule: typeof Esbuild | undefined;
  let closed: boolean = false;
  let revision: number = 0;
  let pending: Promise<undefined> = Promise.resolve(undefined);
  function esbuildOf(): typeof Esbuild {
    if (esbuildModule === undefined) {
      const loaded: typeof Esbuild = loadProductionDependency<typeof Esbuild>(
        root,
        "esbuild",
      );
      esbuildModule = loaded;
      return loaded;
    }
    return esbuildModule;
  }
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
      compiler.close();
      sources.clear();
      staged.clear();
      archives.clear();
      addresses.clear();
      owners.clear();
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
      realRoot ??= realpath(folder).catch((error: unknown): never => {
        realRoot = undefined;
        throw error;
      });
      if (
        !isProductionCheckPathWithin(await realRoot, entry) ||
        (path.basename(path.dirname(id)) !== "motion-tracks" &&
          !(await requestsPreparation(entry)))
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
        const esbuild: typeof Esbuild = esbuildOf();
        const { program, inputs }: Awaited<ReturnType<IMotionCompiler["identify"]>> =
          await compiler.identify();
        if (closed) throw new Error("The motion server has closed");
        for (const input of inputs) this.addWatchFile(input);
        const keptFile: string = path.join(
          readProductionLayout(root).cache("motion-programs"),
          `${hashText(JSON.stringify([root, entry, esbuild.version, MOTION_BUNDLE_OPTIONS])).slice(-64)}.json`,
        );
        const record = await keepBundledRecord(keptFile, false, async (tell) => {
          const built: Esbuild.BuildResult<{ write: false; metafile: true }> =
            await esbuild.build({
              absWorkingDir: root,
              entryPoints: [entry],
              bundle: true,
              write: false,
              platform: "node",
              format: "cjs",
              target: "es2022",
              metafile: true,
              logLevel: "silent",
              plugins: [
                createBundleInputPlugin(tell),
                createPositionBundlePlugin(positions),
              ],
              logOverride: {
                "unsupported-dynamic-import": "error",
                "unsupported-require-call": "error",
              },
            });
          return built.outputFiles[0]!.text;
        });
        if (closed) throw new Error("The motion server has closed");
        for (const input of record.files) {
          this.addWatchFile(input);
          if (/\.[cm]?[jt]s$/u.test(input))
            try {
              positions(input, (): string => readFileSync(input, "utf8"));
            } catch {
              // A file that disappeared is verified by the next record read.
            }
        }
        const bundle: string = record.script;
        const archive: IMotionArchive = await loadMotionArchive({
          staged,
          load: async (digest: string) => {
            if (closed) throw new Error("The motion server has closed");
            sources.set(entry, digest);
            return compiler.load();
          },
          program,
          storage,
          entry,
          bundle,
          held: archives,
          watch: (file: string) => this.addWatchFile(file),
        });
        if (closed) throw new Error("The motion server has closed");
        const key: string = publishMotionArchive(
          archives,
          addresses,
          entry,
          requested,
          archive,
          owners,
        );
        return writeMotionPageModule(archives.get(key)!);
      } finally {
        release(undefined);
      }
    },
  };
}

/** Read beyond the head only if its directive prologue might continue. */
async function requestsPreparation(entry: string): Promise<boolean> {
  const file = await open(entry, "r");
  try {
    const head: Buffer = Buffer.alloc(4096);
    const { bytesRead } = await file.read(head);
    const source: string = head.toString("utf8", 0, bytesRead);
    if (bytesRead === 0) return false;
    const answer = asksPreparation(source, true);
    if (answer !== undefined) return answer;
    const rest: Buffer = await file.readFile();
    return asksPreparation(Buffer.concat([head.subarray(0, bytesRead), rest]).toString("utf8"));
  } finally {
    await file.close();
  }
}

/** The bundling options and source-position transform that decide a motion entry bundle. */
const MOTION_BUNDLE_OPTIONS: string = "motion-node-cjs-es2022-positions-v2";
