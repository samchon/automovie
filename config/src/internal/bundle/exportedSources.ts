import type { IWorkspaceManifest } from "./IWorkspaceManifest";

/**
 * The TypeScript source behind each public path of a package, such as `"."`.
 *
 * A path that states conditions counts by its `default`. A path to anything
 * else than a TypeScript source, such as a data file, is left out.
 *
 * @param manifest The package's manifest.
 */
export function exportedSources(
  manifest: IWorkspaceManifest,
): Map<string, string> {
  const sources: Map<string, string> = new Map();
  for (
    const [at, target] of
    Object.entries(manifest.exports ?? { ".": manifest.main ?? "" })
  ) {
    const source: string | undefined = typeof target === "string"
      ? target
      : target.default;
    if (source !== undefined && /\.[cm]?tsx?$/u.test(source))
      sources.set(at, source);
  }
  return sources;
}
