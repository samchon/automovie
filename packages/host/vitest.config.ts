import * as path from "node:path";
import { mergeConfig } from "vitest/config";

import base from "../../config/vitest.config";

/** The workspace's pnpm store, whose hoisted folder links every SDK package. */
const store: string = path.resolve(__dirname, "../../node_modules/.pnpm");

/**
 * The runner's `NODE_PATH` without the folders pnpm's bin shim adds inside the
 * store. The CLI's draw hosts fingerprint the SDK packages Node's lookup finds,
 * global folders included, so through the shim's folders every unit's
 * production would reach this repository's packages and hash its live tree.
 */
const NODE_PATH: string = (process.env.NODE_PATH ?? "")
  .split(path.delimiter)
  .filter((folder: string): boolean => {
    if (folder === "") return false;
    const relative: string = path.relative(store, path.resolve(folder));
    return relative.startsWith("..") || path.isAbsolute(relative);
  })
  .join(path.delimiter);

export default mergeConfig(base, {
  test: {
    env: { NODE_PATH },
    server: {
      deps: {
        external: [/^#production-check-entry$/, /importProductionCheckEntry\.mts$/],
      },
    },
  },
});
