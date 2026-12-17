import * as path from "node:path";

/**
 * The folder a capture writes: the configured `--out` against the production,
 * else `media/capture/<name>` there.
 */
export function resolveCaptureFolder(
  root: string,
  out: string | null,
  name: string,
): string {
  return path.resolve(root, out ?? path.join("media", "capture", name));
}
