import type { IAutoMoviePreparationHost } from "@automovie/interface";
import { Module, createRequire } from "node:module";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { compileFunction } from "node:vm";

import { reportMotionFindings } from "../doctor/reportMotionFindings";

/** Read operations of Node's file system that reveal an external input. */
const READ_METHODS: ReadonlySet<string> = new Set([
  "readlink",
  "readlinkSync",
  "glob",
  "globSync",
  "statfs",
  "statfsSync",
  "openAsBlob",
  "watch",
  "watchFile",
  "read",
  "readSync",
  "readv",
  "readvSync",
  "fstat",
  "fstatSync",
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
function readTarget(value: unknown): string | null {
  if (typeof value === "string") return path.resolve(value);
  if (value instanceof URL) {
    try {
      return fileURLToPath(value);
    } catch {
      return null;
    }
  }
  return null;
}

/** Wrap a file-system module so that its reads are reported before they run. */
function wrapFileSystem<T extends object>(
  module: T,
  onRead: ((file: string | null) => void) | undefined,
  wrappers: WeakMap<object, object>,
  consumed?: (file: string, bytes: Buffer) => void,
): T {
  if (onRead === undefined) return module;
  const known = wrappers.get(module);
  if (known) return known as T;
  const proxy = new Proxy(module, {
    get(target, property): unknown {
      const value: unknown = Reflect.get(target, property, target);
      if (property === "promises" && value && typeof value === "object")
        return wrapFileSystem(value, onRead, wrappers, consumed);
      if (typeof property !== "string" || !READ_METHODS.has(property) || typeof value !== "function")
        return value;
      const prior = wrappers.get(value);
      if (prior) return prior;
      // Preserve method properties (including .native), receiver and return
      // identity. Only synchronous whole-file reads have a reusable witness.
      const method = new Proxy(value, {
        apply(original, receiver, args): unknown {
          const file = readTarget(args[0]);
          onRead(file);
          if (property !== "readFileSync") onRead(null);
          let result: unknown;
          try {
            result = Reflect.apply(original, receiver, args);
          } catch (error) {
            if (consumed && (error as NodeJS.ErrnoException)?.code !== "ENOENT") onRead(null);
            throw error;
          }
          if (consumed && file !== null && property === "readFileSync") {
            if (Buffer.isBuffer(result)) consumed(file, result);
            else if (typeof result === "string" && (args[1] === "utf8" || args[1] === "utf-8"))
              consumed(file, Buffer.from(result));
            else onRead(null);
          }
          return result;
        },
        get(original, key): unknown {
          if (key === "native") onRead(null);
          return Reflect.get(original, key);
        },
      });
      wrappers.set(value, method);
      return method;
    },
  });
  wrappers.set(module, proxy);
  return proxy;
}

/** Run a trusted CommonJS bundle with its own progress callback and give its default export. */
export async function runMotionBundle(
  filename: string,
  bundle: string,
  write: (line: string) => void,
  onRead?: (file: string | null) => void,
  consumed?: (file: string, bytes: Buffer) => void,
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
  const wrappers = new WeakMap<object, object>();
  const load = ((specifier: string): unknown => {
    const loaded: unknown = baseRequire(specifier);
    if (specifier === "node:fs" || specifier === "fs")
      return wrapFileSystem(loaded as object, onRead, wrappers, consumed);
    if (specifier === "node:fs/promises" || specifier === "fs/promises")
      return wrapFileSystem(loaded as object, onRead, wrappers, consumed);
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
