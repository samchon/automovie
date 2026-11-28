import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as path from "node:path";

import { readErrorCode } from "../../file/internal/readErrorCode";

/*
 * The source digest of a drawn capture's resume identity: what the draw reads
 * that neither the plan nor the revision proves.
 *
 * The revision names the production's commit, and only `+changes` when the
 * tree differs from it, so the digest adds the bytes of every file that
 * differs: tracked files changed against the commit, staged or not, and
 * untracked files git does not ignore, each hashed as it is now, or null when
 * deleted. It also adds the module path, the props file's text and the
 * backend with its Chromium version, which no file in the tree states.
 *
 * Git ignores `node_modules`, and a linked SDK rebuilt in place changes no
 * lockfile, so the digest also adds every installed `@automovie/*` package:
 * its name, version and the bytes of the entry files its manifest names.
 * An unbundled entry only re-exports, so a rebuild of the files behind it
 * goes unseen; listing every installed file instead costs tens of seconds per
 * capture on tens of thousands of files.
 *
 * Outside a git checkout, or without git, nothing proves the source, so it
 * returns null.
 */
export async function digestCaptureSource(
  props: digestCaptureSource.IProps,
): Promise<string | null> {
  const { root } = props;
  let changed: string[];
  try {
    changed = [
      ...new Set([
        ...git(root, [
          "diff",
          "--name-only",
          "--relative",
          "-z",
          "HEAD",
          "--",
          ".",
        ]),
        ...git(root, ["ls-files", "-z", "--others", "--exclude-standard"]),
      ]),
    ].sort(compareOrdinal);
  } catch {
    return null;
  }
  const files: [string, string | null][] = await Promise.all(
    changed.map(
      async (name: string): Promise<[string, string | null]> => [
        name,
        await hashFile(path.join(root, name)),
      ],
    ),
  );
  return sha256(
    JSON.stringify([
      path
        .relative(root, path.resolve(root, props.module))
        .split(path.sep)
        .join("/"),
      props.props === null
        ? null
        : await fs.readFile(path.resolve(root, props.props), "utf8"),
      props.backend,
      files,
      await readInstalledPackages(root),
    ]),
  );
}

export namespace digestCaptureSource {
  /* What a drawn capture reads besides its plan and revision. */
  export interface IProps {
    /* The production's root folder. */
    root: string;

    /* The subject module, relative to `root` or absolute. */
    module: string;

    /* The props JSON file, or null. */
    props: string | null;

    /* The host's backend and Chromium version. */
    backend: string;
  }
}

/* An installed package as the digest states it. */
type InstalledPackage = [
  name: string,
  version: string,
  entries: [file: string, sha256: string | null][],
];

/* The manifest fields that decide what a package is and where it starts. */
interface IPackageManifest {
  name: string;
  version: string;
  main?: string;
  module?: string;
  types?: string;
  typings?: string;
  browser?: string | Record<string, string | false>;
  exports?: ExportTarget;
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/* A manifest's `exports`: a path, conditions or subpaths, fallbacks, or null. */
type ExportTarget =
  | string
  | null
  | ExportTarget[]
  | { [key: string]: ExportTarget };

/* The package scope the digest covers. */
const SCOPE: string = "@automovie";

/*
 * Every `@automovie/*` package the production resolves, found as
 * `loadProductionModule` finds one: the scope folders on the production's
 * `node_modules` lookup paths, then each found package's own `@automovie/*`
 * dependencies, resolved from that package's real folder, since a pnpm
 * install keeps transitive packages beside their dependent only. The first
 * lookup path holding a name wins, as in Node, and each real folder counts
 * once, sorted so the digest does not follow the file system's listing order.
 */
async function readInstalledPackages(
  root: string,
): Promise<InstalledPackage[]> {
  const seen: Set<string> = new Set();
  const found: InstalledPackage[] = [];
  async function visit(from: string, names: readonly string[]): Promise<void> {
    for (const name of names) {
      const folder: string | null = await locate(from, name);
      if (folder === null || seen.has(folder)) continue;
      seen.add(folder);
      const manifest: IPackageManifest = JSON.parse(
        await fs.readFile(path.join(folder, "package.json"), "utf8"),
      );
      found.push([
        manifest.name,
        manifest.version,
        await Promise.all(
          entryFiles(manifest).map(
            async (file: string): Promise<[string, string | null]> => [
              file,
              await hashFile(path.join(folder, file)),
            ],
          ),
        ),
      ]);
      await visit(
        folder,
        [
          manifest.dependencies,
          manifest.optionalDependencies,
          manifest.peerDependencies,
        ].flatMap((deps: Record<string, string> | undefined): string[] =>
          Object.keys(deps ?? {}).filter((dep: string): boolean =>
            dep.startsWith(`${SCOPE}/`),
          ),
        ),
      );
    }
  }
  const scoped: string[] = [];
  for (const directory of lookupPaths(root))
    for (const entry of await listFolder(path.join(directory, SCOPE)))
      scoped.push(`${SCOPE}/${entry}`);
  await visit(root, [...new Set(scoped)]);
  return found
    .map((row: InstalledPackage): [string, InstalledPackage] => [
      JSON.stringify(row),
      row,
    ])
    .sort(
      (a: [string, InstalledPackage], b: [string, InstalledPackage]): number =>
        a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0,
    )
    .map(([, row]: [string, InstalledPackage]): InstalledPackage => row);
}

/* The `node_modules` folders Node searches from `from`, nearest first. */
function lookupPaths(from: string): string[] {
  return (
    createRequire(path.join(from, "package.json")).resolve.paths(SCOPE) ?? []
  );
}

/* The real folder of the package `name` resolves to from `from`, or null. */
async function locate(from: string, name: string): Promise<string | null> {
  for (const directory of lookupPaths(from)) {
    const folder: string = path.join(directory, ...name.split("/"));
    try {
      await fs.access(path.join(folder, "package.json"));
    } catch {
      continue;
    }
    return fs.realpath(folder);
  }
  return null;
}

/*
 * The files a manifest names as entries: `main`, `module`, `types`,
 * `typings`, a string `browser` and every `exports` target, relative to the
 * package and sorted. A subpath pattern such as `./lib/*.js` names no single
 * file, so it is left out.
 */
function entryFiles(manifest: IPackageManifest): string[] {
  const targets: string[] = [];
  function collect(value: ExportTarget): void {
    if (typeof value === "string") targets.push(value);
    else if (value !== null)
      for (const inner of Object.values(value)) collect(inner);
  }
  collect([
    manifest.main ?? null,
    manifest.module ?? null,
    manifest.types ?? null,
    manifest.typings ?? null,
    typeof manifest.browser === "string" ? manifest.browser : null,
    manifest.exports ?? null,
  ]);
  return [
    ...new Set(
      targets
        .filter((target: string): boolean => !target.includes("*"))
        .map((target: string): string => path.posix.normalize(target)),
    ),
  ].sort(compareOrdinal);
}

/* Order strings by UTF-16 code unit, independent of locale. */
function compareOrdinal(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/* The names in a folder, or none when it does not exist. */
async function listFolder(folder: string): Promise<string[]> {
  try {
    return await fs.readdir(folder);
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return [];
    throw error;
  }
}

/* The paths git prints, NUL-separated and relative to `root`. */
function git(root: string, args: string[]): string[] {
  return execFileSync("git", ["-C", root, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    windowsHide: true,
  })
    .split("\0")
    .filter((name: string): boolean => name !== "");
}

async function hashFile(file: string): Promise<string | null> {
  try {
    return sha256(await fs.readFile(file));
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
}

function sha256(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}
