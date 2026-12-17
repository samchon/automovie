import type { IAutoMoviePreparationHost } from "@automovie/interface";
import { Module, createRequire } from "node:module";
import * as path from "node:path";
import { compileFunction } from "node:vm";

import { reportMotionFindings } from "../doctor/reportMotionFindings";

/** Run a trusted CommonJS motion bundle with its own progress callback. */
export async function runMotionBundle(
  filename: string,
  bundle: string,
  write: (line: string) => void,
): Promise<Buffer> {
  // Bind both names locally so even an asynchronous export cannot replace
  // the process-wide progress callback or report to another preparation.
  const host: IAutoMoviePreparationHost = Object.create(globalThis);
  host.__automovieMotionProgress = (
    event: IAutoMoviePreparationHost.IEvent,
  ): void => {
    if (event.type === "action" && event.milliseconds === undefined)
      console.error("prepare:", event.performer, event.act);
    else if (event.type === "findings")
      reportMotionFindings(event.errors, write);
  };
  const entry: Module = new Module(filename);
  entry.filename = filename;
  const load: NodeJS.Require = createRequire(filename);
  entry.require = load;
  compileFunction(
    bundle,
    ["exports", "require", "module", "__filename", "__dirname", "globalThis", "global"],
    { filename },
  ).call(entry.exports, entry.exports, load, entry, filename, path.dirname(filename), host, host);
  const track: unknown = await entry.exports.default;
  if (track === undefined)
    throw new Error("A motion module must default-export prepared tracks");
  return Buffer.from(JSON.stringify(track, (
    _key: string,
    value: unknown,
  ): unknown => {
    if (
      typeof value === "function" ||
      typeof value === "symbol" ||
      value instanceof Map ||
      value instanceof Set ||
      ArrayBuffer.isView(value)
    )
      throw new Error("A motion module must export plain track data");
    return value;
  }));
}
