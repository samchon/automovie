import { createRequire } from "node:module";
import * as path from "node:path";

import { PRODUCTION_HOST_SETUP } from "./PRODUCTION_HOST_SETUP";

/** Resolve from the production so a global launcher cannot select its own SDK. */
export async function loadProductionHost(
  root: string,
  resolve: (id: string) => string = createRequire(
    path.join(root, "package.json"),
  ).resolve,
  load: (entry: string) => Promise<IExecutable> = async (
    entry: string,
  ): Promise<IExecutable> => import(entry),
): Promise<IExecutable> {
  let entry: string;
  try {
    entry = resolve("@automovie/host/executable");
  } catch (cause) {
    if (
      !(cause instanceof Error) ||
      !("code" in cause) ||
      (cause.code !== "MODULE_NOT_FOUND" &&
        cause.code !== "ERR_PACKAGE_PATH_NOT_EXPORTED")
    )
      throw cause;
    throw new Error(
      `Install @automovie/host alongside this production's SDK in ${root}.\n${PRODUCTION_HOST_SETUP}`,
      { cause },
    );
  }
  return load(entry);
}

interface IExecutable {
  run(
    argv: readonly string[],
    root: string,
    commandDirectory: string,
  ): Promise<number>;
}
