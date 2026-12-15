import { realpath } from "node:fs/promises";
import path from "node:path";

/**
 * Resolve a production-relative source, data or artifact path under a canonical
 * production root. Creation resolves the existing parent without following an
 * already-present destination.
 */
export async function resolveMotionTakePath(
  root: string,
  reference: string,
  mode: "read" | "create",
): Promise<string> {
  const absolute: string = path.join(root, ...reference.split("/"));
  const check: string = mode === "read" ? absolute : path.dirname(absolute);
  const canonical: string = await realpath(check).catch((cause: unknown) => {
    throw new Error(`Motion take path is unavailable: ${reference}`, { cause });
  });
  const relative: string = path.relative(root, canonical);
  if (
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  )
    throw new Error(`Motion take path escapes the production: ${reference}`);

  return mode === "read"
    ? canonical
    : path.join(canonical, path.basename(absolute));
}
