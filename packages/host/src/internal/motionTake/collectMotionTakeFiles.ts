import { AutoMovieGeometryText } from "@automovie/geometry";
import type * as Esbuild from "esbuild";
import { existsSync } from "node:fs";
import { isBuiltin } from "node:module";
import path from "node:path";

import { hashFile } from "../file/hashFile";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { IMotionTakeGraph } from "./IMotionTakeGraph";
import { resolveMotionTakePath } from "./resolveMotionTakePath";

/**
 * Fingerprint the runtime source graph without executing it. Installed package
 * edges remain external and are returned by name for their identity. A dynamic
 * import with a computed name is refused with its file and line.
 */
export async function collectMotionTakeFiles(
  root: string,
  source: string,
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
  const packages: { name: string; issuer: string }[] = [];
  for (const [file, input] of Object.entries(graph.metafile.inputs)) {
    references.add(file.split(path.sep).join("/"));
    for (const imported of input.imports) {
      if (!imported.external || isBuiltin(imported.path)) continue;
      const segments: string[] = imported.path.split("/");
      packages.push({
        name: segments
          .slice(0, imported.path.startsWith("@") ? 2 : 1)
          .join("/"),
        issuer: file,
      });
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
    files.push({ path: reference, sha256: await hashFile(location) });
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
  return { files, packages, imports };
}
