import type { IAutoMoviePreparationHost } from "@automovie/interface";
import { Module, createRequire } from "node:module";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { compileFunction } from "node:vm";

import { reportMotionFindings } from "../doctor/reportMotionFindings";

/** Read operations of Node's file system that reveal an external input. */
const READ_METHODS: ReadonlySet<string> = new Set([
  "readFileSync",
  "readFile",
  "createReadStream",
  "openSync",
  "open",
  "readdirSync",
  "readdir",
  "opendirSync",
  "opendir",
  "statSync",
  "stat",
  "lstatSync",
  "lstat",
  "existsSync",
  "accessSync",
  "access",
  "realpathSync",
  "realpath",
]);

/** Record the target of one file system call, or null when it cannot be established. */
function recordTarget(value: unknown, onRead?: (file: string | null) => void): void {
  if (onRead === undefined) return;
  if (typeof value === "string") onRead(path.resolve(value));
  else if (Buffer.isBuffer(value)) onRead(path.resolve(value.toString("utf8")));
  else if (value instanceof URL) {
    try {
      onRead(fileURLToPath(value));
    } catch {
      onRead(null);
    }
  } else onRead(null);
}

/** Wrap a file-system module so that its reads are reported before they run. */
function wrapFileSystem<T extends object>(
  module: T,
  onRead?: (file: string | null) => void,
): T {
  if (onRead === undefined) return module;
  return new Proxy(module, {
    get(target, property): unknown {
      if (property === "promises" && "promises" in target) {
        const promises: object = (target as { promises: object }).promises;
        return wrapFileSystem(promises, onRead);
      }
      const value: unknown = Reflect.get(target, property, target);
      if (
        typeof property === "string" &&
        READ_METHODS.has(property) &&
        typeof value === "function"
      )
        return (...args: unknown[]): unknown => {
          recordTarget(args[0], onRead);
          return (value as (...items: unknown[]) => unknown).apply(target, args);
        };
      return typeof value === "function"
        ? (value as (...items: unknown[]) => unknown).bind(target)
        : value;
    },
  });
}

/** Run a trusted CommonJS bundle with its own progress callback and give its default export. */
export async function runMotionBundle(
  filename: string,
  bundle: string,
  write: (line: string) => void,
  onRead?: (file: string | null) => void,
): Promise<unknown> {
  // Bind both names locally so even an asynchronous export cannot replace
  // the process-wide progress callback or report to another preparation.
  const host: IAutoMoviePreparationHost = Object.create(globalThis);
  host.__automovieMotionProgress = (
    event: IAutoMoviePreparationHost.IEvent,
  ): void => {
    if (event.type === "statement" && event.milliseconds === undefined)
      console.error("prepare:", event.staging, event.part);
    else if (event.type === "findings")
      reportMotionFindings(event.errors, write);
  };
  const entry: Module = new Module(filename);
  entry.filename = filename;
  const baseRequire: NodeJS.Require = createRequire(filename);
  const load = ((specifier: string): unknown => {
    const loaded: unknown = baseRequire(specifier);
    if (specifier === "node:fs" || specifier === "fs")
      return wrapFileSystem(loaded as object, onRead);
    if (specifier === "node:fs/promises" || specifier === "fs/promises")
      return wrapFileSystem(loaded as object, onRead);
    return loaded;
  }) as NodeJS.Require;
  load.resolve = baseRequire.resolve;
  load.cache = baseRequire.cache;
  load.extensions = baseRequire.extensions;
  load.main = baseRequire.main;
  entry.require = load;
  compileFunction(
    bundle,
    ["exports", "require", "module", "__filename", "__dirname", "globalThis", "global"],
    { filename },
  ).call(entry.exports, entry.exports, load, entry, filename, path.dirname(filename), host, host);
  return await entry.exports.default;
}
