// Prepare what `AutoMovieCliScaffold.create` reads from `generated`, which git
// ignores and the package publishes:
//
// - `generated/scaffold.json`: every file the scaffold ships, planned from the
//   files Git tracks, with its source in this package and its installed path;
// - `generated/skills`: the repository skill pages that plan names;
// - `generated/pnpm-workspace.json`: the names of every published SDK package,
//   the default-catalog ranges of the third-party packages the starters depend
//   on or the SDK takes as peers, read from the repository's own
//   pnpm-workspace.yaml, and its build policy for all of them. The range of an
//   SDK package is the CLI's own version, read at creation.
import { execFileSync } from "node:child_process";
import {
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

// Node runs this file directly (`node scripts/prepare.ts`), so the process's
// script path locates the package. `import.meta` would keep it out of the
// test program, whose CommonJS settings type-check it.
const PACKAGE: string = resolve(process.argv[1]!, "../..");
const ROOT: string = resolve(PACKAGE, "../..");
const SCAFFOLD: string = resolve(PACKAGE, "scaffold");
const GENERATED: string = resolve(PACKAGE, "generated");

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
  const page: string = resolve(SKILLS, source.slice("generated/skills/".length));
  writeFileSync(destination, readFileSync(page, "utf8").replace(/\r\n?/gu, "\n"));
}
writeFileSync(
  resolve(GENERATED, "scaffold.json"),
  JSON.stringify(layers, null, 2),
);

/** The fields read from a repository or starter manifest. */
interface IManifest {
  name: string;
  private?: boolean;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** The files of a folder that Git tracks, relative to it, with `/`. */
function listTracked(directory: string, ...paths: string[]): string[] {
  return execFileSync("git", ["ls-files", "-z", "--", ...paths], {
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
const packages: string = resolve(ROOT, "packages");
const published: IManifest[] = listTracked(packages, ":(glob)*/package.json")
  .map((file: string): string => resolve(packages, file))
  .map((file: string): IManifest => JSON.parse(readFileSync(file, "utf8")))
  .filter((manifest: IManifest): boolean => manifest.private !== true);
const automovie: Set<string> = new Set(
  published.map((manifest: IManifest): string => manifest.name),
);

// A production may add any SDK package, so its catalogs also offer what those
// packages expect beside them.
const needed: Set<string> = new Set(
  published
    .flatMap((manifest: IManifest): string[] =>
      Object.keys(manifest.peerDependencies ?? {}),
    )
    .filter((name: string): boolean => !automovie.has(name)),
);
// SDK packages use the `automovie` catalog. Every other package uses the
// default catalog (`catalog:`), so a production never sees this repository's
// own catalog names.
for (const layer of ["production", "workspace"]) {
  const manifest: IManifest = JSON.parse(
    readFileSync(resolve(SCAFFOLD, layer, "package.json"), "utf8"),
  );
  for (const [name, specifier] of Object.entries({
    ...manifest.dependencies,
    ...manifest.devDependencies,
  })) {
    const expected: string = automovie.has(name)
      ? "catalog:automovie"
      : "catalog:";
    if (specifier !== expected)
      throw new Error(
        `scaffold/${layer}/package.json: ${name} must use ${expected}`,
      );
    if (!automovie.has(name)) needed.add(name);
  }
}
// The range of a third-party package is the one repository catalog entry
// naming it.
const defaults: Record<string, string> = {};
for (const name of [...needed].sort(compare)) {
  const ranges: Set<string> = new Set(
    Object.values(workspace.catalogs).flatMap(
      (catalog: Record<string, string>): string[] =>
        catalog[name] === undefined ? [] : [catalog[name]],
    ),
  );
  if (ranges.size !== 1)
    throw new Error(
      `${name} needs exactly one range in the pnpm-workspace.yaml catalogs, found ${ranges.size}`,
    );
  defaults[name] = [...ranges][0]!;
}
// Build policy only for packages the catalogs offer; the repository's policy
// for its own tools never reaches a production.
const dependencies: Set<string> = new Set([
  ...automovie,
  ...Object.keys(defaults),
]);
writeFileSync(
  resolve(GENERATED, "pnpm-workspace.json"),
  JSON.stringify(
    {
      automovie: [...automovie].sort(compare),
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

/** Code-unit order, the same on every machine. */
function compare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
