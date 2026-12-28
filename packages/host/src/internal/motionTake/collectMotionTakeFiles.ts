import { AutoMovieGeometryText } from "@automovie/geometry";
import type * as Esbuild from "esbuild";
import { existsSync } from "node:fs";
import { isBuiltin } from "node:module";
import path from "node:path";

import type { InstalledFileHash } from "../file/InstalledFileHash";
import { createInstalledFileHash } from "../file/createInstalledFileHash";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { IMotionTakeGraph } from "./IMotionTakeGraph";
import { resolveMotionTakePath } from "./resolveMotionTakePath";

/**
 * Fingerprint the runtime source graph without executing it. Installed package
 * edges remain external and are returned by name for their identity. A dynamic
 * import with a computed name is refused with its file and line.
 *
 * @param hash Digests the files. Takes that share it read each file once.
 */
export async function collectMotionTakeFiles(
  root: string,
  source: string,
  hash: InstalledFileHash = createInstalledFileHash(),
): Promise<IMotionTakeGraph> {
  const module: string = await resolveMotionTakePath(root, source, "read");
  const esbuild: typeof Esbuild = loadProductionDependency(root, "esbuild");
  const graph: Esbuild.BuildResult<{ metafile: true; write: false }> =
    await esbuild.build({
      absWorkingDir: root,
      entryPoints: [module],
      bundle: true,
      packages: "external",
      platform: "node",
      format: "esm",
      metafile: true,
      write: false,
      logLevel: "silent",
      logOverride: {
        "unsupported-dynamic-import": "error",
        "unsupported-require-call": "error",
      },
    });
  const references: Set<string> = new Set([source]);
  // The compiler options and path aliases of a TypeScript production.
  if (existsSync(path.join(root, "tsconfig.json")))
    references.add("tsconfig.json");
  // Files of one folder resolve a package alike, so each folder names it once.
  const packages: Map<string, { name: string; issuer: string }> = new Map();
  for (const [file, input] of Object.entries(graph.metafile.inputs)) {
    references.add(file.split(path.sep).join("/"));
    for (const imported of input.imports) {
      if (!imported.external || isBuiltin(imported.path)) continue;
      const name: string = imported.path
        .split("/")
        .slice(0, imported.path.startsWith("@") ? 2 : 1)
        .join("/");
      const place: string = `${path.dirname(file)}\u0000${name}`;
      if (!packages.has(place)) packages.set(place, { name, issuer: file });
    }
  }

  const files: { path: string; sha256: string }[] = [];
  const canonical: Map<string, string> = new Map();
  for (const reference of [...references].sort(
    AutoMovieGeometryText.compareCodeUnits,
  )) {
    const location: string = await resolveMotionTakePath(
      root,
      reference,
      "read",
    );
    canonical.set(reference, location);
    const sha256: string | null = await hash(location);
    if (sha256 === null)
      throw new Error(`take-provenance: ${reference} is not a file`);
    files.push({ path: reference, sha256 });
  }
  // Use the measured graph's local edges at runtime. Native imports then read
  // the same files for extensionless spellings and project TypeScript aliases.
  const imports: Map<string, Map<string, string>> = new Map();
  for (const [file, input] of Object.entries(graph.metafile.inputs)) {
    const location: string = canonical.get(file.split(path.sep).join("/"))!;
    const aliases: Map<string, string> = new Map();
    for (const imported of input.imports) {
      if (imported.external || imported.original === undefined) continue;
      const resolved: string | undefined = canonical.get(
        imported.path.split(path.sep).join("/"),
      );
      if (resolved !== undefined) aliases.set(imported.original, resolved);
    }
    if (aliases.size !== 0) imports.set(location, aliases);
  }
  return { files, packages: [...packages.values()], imports };
}
