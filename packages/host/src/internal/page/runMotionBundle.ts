import type { IAutoMoviePreparationHost } from "@automovie/interface";
import { Module, createRequire } from "node:module";
import * as path from "node:path";
import { compileFunction } from "node:vm";

import { reportMotionFindings } from "../doctor/reportMotionFindings";

import type { IMotionModule } from "./IMotionModule";

/** Run a trusted CommonJS motion bundle with its own progress callback. */
export async function runMotionBundle(
  filename: string,
  bundle: string,
  write: (line: string) => void,
): Promise<IMotionModule> {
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
  const source: IMotionModule = await entry.exports.default;
  if (
    !source ||
    !Array.isArray(source.declarations) ||
    typeof source.performance !== "string" ||
    !Array.isArray(source.rates)
  )
    throw new Error("A motion module must default-export declarations, performance and rates");
  return source;
}
