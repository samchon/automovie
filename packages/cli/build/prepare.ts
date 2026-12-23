// Prepare what `AutoMovieCliScaffold.create` reads from `generated`, which git
// ignores and the package publishes:
//
// - `generated/scaffold.json`: every file the scaffold ships, planned from the
//   files Git tracks, with its source in this package and its installed path;
// - `generated/skills`: the repository skill pages that plan names;
// - `generated/pnpm-workspace.json`: the default-catalog ranges of the
//   scaffold's third-party dependencies, read from the repository's own
//   pnpm-workspace.yaml, with its build policy for those dependencies. The
//   `automovie` catalog lists names only; its range is the CLI's own
//   version, read at creation.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { parse } from "yaml";

import type { IScaffoldFile } from "../src/internal/scaffold/IScaffoldFile.ts";
import type { ScaffoldLayer } from "../src/internal/scaffold/ScaffoldLayer.ts";
import { planScaffoldFiles } from "../src/internal/scaffold/planScaffoldFiles.ts";

// Node runs this file directly (`node build/prepare.ts`), so the process's
// script path locates the package. `import.meta` would keep it out of the
// test program, whose CommonJS settings type-check it.
const BUILD: string = dirname(resolve(process.argv[1]!));
const ROOT: string = resolve(BUILD, "../../..");
const SCAFFOLD: string = resolve(BUILD, "../scaffold");
const GENERATED: string = resolve(BUILD, "../generated");

// Git's index holds exactly the authored files, so no local tool's output can
// ship. A file deleted from the working tree but not yet from the index does
// not ship either.
const SKILLS: string = resolve(ROOT, ".agents/skills");
const layers: Readonly<Record<ScaffoldLayer, readonly IScaffoldFile[]>> =
  planScaffoldFiles(listTracked(SCAFFOLD), listTracked(SKILLS));

// Rebuilt whole, so an item a placeholder no longer names cannot ship.
rmSync(GENERATED, { force: true, recursive: true });
mkdirSync(GENERATED, { recursive: true });
for (const { source } of Object.values(layers).flat()) {
  if (!source.startsWith("generated/skills/")) continue;
  const destination: string = resolve(GENERATED, "..", source);
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(
    resolve(SKILLS, source.slice("generated/skills/".length)),
    destination,
  );
}
writeFileSync(
  resolve(GENERATED, "scaffold.json"),
  JSON.stringify(layers, null, 2),
);

/** The files of a folder that Git tracks, relative to it, with `/`. */
function listTracked(directory: string): string[] {
  return execFileSync("git", ["ls-files", "-z"], {
    cwd: directory,
    encoding: "utf8",
  })
    .split("\0")
    .filter(
      (file: string): boolean =>
        file !== "" && existsSync(resolve(directory, file)),
    );
}

const workspace: {
  catalogs: Record<string, Record<string, string>>;
  allowBuilds: Record<string, boolean>;
} = parse(readFileSync(resolve(ROOT, "pnpm-workspace.yaml"), "utf8"));
// SDK packages use the `automovie` catalog. Every other package uses the
// default catalog (`catalog:`), so a production never sees this repository's
// own catalog names; its range is the one repository catalog entry naming it.
const automovie: Set<string> = new Set();
const defaults: Record<string, string> = {};
for (const layer of ["production", "workspace"]) {
  const manifest: Record<string, Record<string, string> | undefined> =
    JSON.parse(readFileSync(resolve(SCAFFOLD, layer, "package.json"), "utf8"));
  for (const [key, specifier] of Object.entries({
    ...manifest.dependencies,
    ...manifest.devDependencies,
  })) {
    if (specifier === "catalog:automovie") {
      automovie.add(key);
      continue;
    }
    if (specifier !== "catalog:")
      throw new Error(
        `scaffold/${layer}/package.json: ${key} must use catalog:automovie or the default catalog:`,
      );
    const ranges: Set<string> = new Set(
      Object.values(workspace.catalogs).flatMap(
        (catalog: Record<string, string>): string[] =>
          catalog[key] === undefined ? [] : [catalog[key]],
      ),
    );
    if (ranges.size !== 1)
      throw new Error(
        `scaffold/${layer}/package.json: ${key} needs exactly one range in the pnpm-workspace.yaml catalogs, found ${ranges.size}`,
      );
    defaults[key] = [...ranges][0]!;
  }
}
// Build policy only for packages the scaffold itself depends on; the
// repository's policy for its own tools never reaches a production.
const dependencies: Set<string> = new Set([
  ...automovie,
  ...Object.keys(defaults),
]);
writeFileSync(
  resolve(GENERATED, "pnpm-workspace.json"),
  JSON.stringify(
    {
      automovie: [...automovie].sort(),
      catalogs: { default: defaults },
      allowBuilds: Object.fromEntries(
        Object.entries(workspace.allowBuilds).filter(
          ([name]: [string, boolean]): boolean => dependencies.has(name),
        ),
      ),
    },
    null,
    2,
  ),
);
