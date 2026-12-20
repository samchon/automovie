import type { AutoMovieCompiler } from "@automovie/compiler";
import { Module, createRequire } from "node:module";
import * as path from "node:path";
import { compileFunction } from "node:vm";

/** Give each changed SDK its own CommonJS module and production resolver. */
export function loadCompilerBundle(
  filename: string,
  bytes: Uint8Array,
): typeof AutoMovieCompiler {
  const entry: Module = new Module(filename);
  entry.filename = filename;
  entry.require = createRequire(filename);
  compileFunction(
    new TextDecoder().decode(bytes),
    ["exports", "require", "module", "__filename", "__dirname"],
    { filename },
  ).call(entry.exports, entry.exports, entry.require, entry, filename, path.dirname(filename));
  return entry.exports.AutoMovieCompiler;
}
