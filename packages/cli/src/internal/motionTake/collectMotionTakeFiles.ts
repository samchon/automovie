import { AutoMovieEngineText } from "@automovie/engine";
import type { BuildResult } from "esbuild";
import { isBuiltin } from "node:module";
import path from "node:path";

import { hashMotionTakeFile } from "./hashMotionTakeFile";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { resolveMotionTakePath } from "./resolveMotionTakePath";

/**
 * Fingerprint the runtime source graph without executing it. Installed package
 * edges remain external and are returned by name for version measurement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the source graph and the boundary with installed packages.
 * @evidence contracts/development/implementation.md#principled-implementation Reads inputs and imports from the existing esbuild resolver's in-memory compilation metadata and hashes the resolved project-relative files. No dynamic module expression that the resolver cannot account for goes unreported, and no bundle is executed or persisted.
 * @evidence contracts/development/implementation.md#efficient-algorithms Builds one in-memory graph with packages external. Streams one digest per distinct reference spelling, including the entry and TypeScript config. Different spellings can resolve to the same file and are measured separately. The build output and file streams are local to the call.
 */
export async function collectMotionTakeFiles(
  root: string,
  source: string,
): Promise<{
  files: { path: string; sha256: string }[];
  packages: { name: string; issuer: string }[];
  imports: ReadonlyMap<string, ReadonlyMap<string, string>>;
}> {
  const module: string = await resolveMotionTakePath(root, source, "read");
  const esbuild: typeof import("esbuild") = loadProductionDependency(
    root,
    "esbuild",
  );
  const graph: BuildResult<{ metafile: true; write: false }> =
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
  const references: Set<string> = new Set([source, "tsconfig.json"]);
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
    AutoMovieEngineText.compareCodeUnits,
  )) {
    const location: string = await resolveMotionTakePath(
      root,
      reference,
      "read",
    );
    canonical.set(reference, location);
    files.push({ path: reference, sha256: await hashMotionTakeFile(location) });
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
