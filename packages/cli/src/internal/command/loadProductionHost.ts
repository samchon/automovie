import { createRequire, findPackageJSON } from "node:module";
import * as path from "node:path";

import type { IProductionHost } from "./IProductionHost";

/**
 * Load the host installed in a production, or return null when it has none.
 *
 * The host is looked up in the `node_modules` folders from the production up,
 * so a launcher installed elsewhere cannot select its own SDK. Node's `require`
 * alone would also search `NODE_PATH`, which pnpm sets to the launcher's
 * packages.
 *
 * @throws When an installed host cannot be read or fails while loading.
 */
export async function loadProductionHost(
  root: string,
): Promise<IProductionHost | null> {
  const manifest: string = path.join(root, "package.json");
  const production: NodeJS.Require = createRequire(manifest);
  let entry: string;
  try {
    findPackageJSON("@automovie/host", manifest);
    entry = production.resolve("@automovie/host");
  } catch (cause) {
    if (
      cause instanceof Error &&
      "code" in cause &&
      (cause.code === "ERR_MODULE_NOT_FOUND" ||
        cause.code === "ERR_PACKAGE_PATH_NOT_EXPORTED")
    )
      return null;
    throw cause;
  }
  const host: IProductionHost | null = production(entry);
  return typeof host?.run === "function" ? host : null;
}
