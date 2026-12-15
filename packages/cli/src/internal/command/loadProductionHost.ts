import type { AutoMovieHostCommand } from "@automovie/host";
import { createRequire } from "node:module";
import * as path from "node:path";

/** Resolve from the production so a global launcher cannot select its own SDK. */
export function loadProductionHost(
  root: string,
  load: ILoader = createRequire(path.join(root, "package.json")),
): typeof AutoMovieHostCommand {
  let entry: string;
  try {
    entry = load.resolve("@automovie/host/command");
  } catch (cause) {
    if (
      !(cause instanceof Error) ||
      !("code" in cause) ||
      (cause.code !== "MODULE_NOT_FOUND" && cause.code !== "ERR_PACKAGE_PATH_NOT_EXPORTED")
    )
      throw cause;
    throw new Error(
      `Install @automovie/host alongside this production's SDK in ${root} with pnpm add -D @automovie/host.`,
      { cause },
    );
  }
  const installed: Pick<
    typeof import("@automovie/host"),
    "AutoMovieHostCommand"
  > = load(entry);
  return installed.AutoMovieHostCommand;
}

interface ILoader {
  (entry: string): Pick<typeof import("@automovie/host"), "AutoMovieHostCommand">;
  resolve(specifier: string): string;
}
