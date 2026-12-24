import type { IAutoMoviePreparationHost } from "@automovie/interface";
import { Module, createRequire } from "node:module";
import * as path from "node:path";
import { compileFunction } from "node:vm";

import { reportMotionFindings } from "../doctor/reportMotionFindings";

/** Run a trusted CommonJS bundle with its own progress callback and give its default export. */
export async function runMotionBundle(
  filename: string,
  bundle: string,
  write: (line: string) => void,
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
  const load: NodeJS.Require = createRequire(filename);
  entry.require = load;
  compileFunction(
    bundle,
    ["exports", "require", "module", "__filename", "__dirname", "globalThis", "global"],
    { filename },
  ).call(entry.exports, entry.exports, load, entry, filename, path.dirname(filename), host, host);
  return await entry.exports.default;
}
