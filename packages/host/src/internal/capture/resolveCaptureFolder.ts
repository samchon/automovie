import * as path from "node:path";

import { readProductionLayout } from "../production/layout/readProductionLayout";

/**
 * The folder a capture writes: the configured `--out` against the production,
 * else the layout's folder of the subject's stills.
 */
export function resolveCaptureFolder(
  root: string,
  out: string | null,
  name: string,
): string {
  return out === null
    ? path.resolve(readProductionLayout(root).stills(name))
    : path.resolve(root, out);
}
