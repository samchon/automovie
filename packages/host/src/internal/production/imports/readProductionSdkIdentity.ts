import { AutoMovieGeometryText } from "@automovie/geometry";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import * as path from "node:path";

import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { createInstalledFileHash } from "../../file/createInstalledFileHash";
import { hashText } from "../../file/hashText";
import type { IResolvedSdkPackage } from "./IResolvedSdkPackage";
import { hashChanges } from "./hashChanges";
import { hashPackageFiles } from "./hashPackageFiles";
import { isPackageRuntimeFile } from "./isPackageRuntimeFile";
import { readProductionSdkPackages } from "./readProductionSdkPackages";

/**
 * Identify the runtime bytes and linked sources of every package the program
 * can load, the SDK's and other authors' alike.
 * Use process lookup for draw hosts that load SDK packages from the enclosing
 * workspace. Production validation receipts start with declared dependencies.
 *
 * @param hash Hashes each file. Whoever reads the identity again hands the same one.
 */
export async function readProductionSdkIdentity(
  root: string,
  scope: "production" | "process" = "production",
  hash: InstalledFileHash = createInstalledFileHash(),
  readTree?: (
    checkout: string,
    revision: string,
    selected: readonly string[],
    load: () => Promise<string>,
  ) => Promise<string>,
): Promise<string> {
  const packages: IResolvedSdkPackage[] = await readProductionSdkPackages(
    root,
    scope,
    hash,
  );
  const checkouts: Map<string, string[]> = new Map();
  const unversioned = new Map<string, IResolvedSdkPackage["signature"][2]>();
  for (const { folder, signature } of packages) {
    if (folder.split(path.sep).includes("node_modules")) continue;
    const checkout: string | null = findCheckout(folder);
    if (checkout === null) unversioned.set(folder, signature[2]);
    else {
      const folders: string[] = checkouts.get(checkout) ?? [];
      folders.push(
        path.relative(checkout, folder).split(path.sep).join("/") || ".",
      );
      checkouts.set(checkout, folders);
    }
  }
  return hashText(
    JSON.stringify([
      packages.map(({ signature, manifest }) => [
        signature,
        hashText(manifest),
      ]),
      await Promise.all(
        packages.map(({ folder, runtimeEntries, signature }) =>
          unversioned.has(folder)
            ? Promise.resolve([])
            : readRuntimeArtifacts(folder, runtimeEntries(), signature[2], hash),
        ),
      ),
      await Promise.all(
        [...checkouts].map(([checkout, folders]) =>
          readCheckout(checkout, folders, hash, readTree),
        ),
      ),
      await Promise.all(
        [...unversioned].map(([folder, entries]) => {
          // Include the same entry bytes in both parts of this identity.
          const known = new Map(entries);
          return hashPackageFiles(folder, "", async (file) =>
            known.get(path.relative(folder, file).split(path.sep).join("/")) ?? hash(file),
          );
        }),
      ),
    ]),
  );
}

/** Hash the emitted runtime files next to the Node entries, including shared chunks. */
async function readRuntimeArtifacts(
  folder: string,
  entries: readonly string[],
  hashed: readonly (readonly [string, string | null])[],
  hash: InstalledFileHash,
): Promise<readonly (readonly [string, string | null])[]> {
  const extensions: Set<string> = new Set(entries.map(path.posix.extname));
  if (extensions.has(".js") || extensions.has(".cjs")) {
    extensions.add(".js");
    extensions.add(".cjs");
  }
  extensions.add(".json");
  const admitted: ReadonlySet<string> = new Set(
    hashed.map(([file]): string => file),
  );
  const directories: string[] = [
    ...new Set(entries.map(path.posix.dirname)),
  ].sort(AutoMovieGeometryText.compareCodeUnits);
  const roots: string[] = [];
  for (const directory of directories) {
    if (
      !roots.some(
        (root: string): boolean =>
          root === "." || directory.startsWith(`${root}/`),
      )
    )
      roots.push(directory);
  }
  return (
    await Promise.all(
      roots.map((directory: string) =>
        hashPackageFiles(
          folder,
          directory,
          hash,
          (file: string): boolean =>
            extensions.has(path.posix.extname(file)) && !admitted.has(file),
        ),
      ),
    )
  ).flat();
}

/** Find the nearest Git worktree of a resolved link, if there is one. */
function findCheckout(folder: string): string | null {
  for (let current: string = folder;; current = path.dirname(current)) {
    if (existsSync(path.join(current, ".git"))) return current;
    if (path.dirname(current) === current) return null;
  }
}

/** Read the linked package trees and changes relative to their recorded bytes. */
async function readCheckout(
  checkout: string,
  folders: string[],
  hash: InstalledFileHash,
  readTree?: (
    checkout: string,
    revision: string,
    selected: readonly string[],
    load: () => Promise<string>,
  ) => Promise<string>,
): Promise<readonly [string, readonly (readonly [string, string | null])[]]> {
  const selected: string[] = [...folders].sort(
    AutoMovieGeometryText.compareCodeUnits,
  );
  let revision: string;
  try {
    revision = (await git(checkout, ["rev-parse", "--verify", "HEAD"])).trim();
  } catch {
    return [
      "unrecorded",
      (
        await Promise.all(
          selected.map((folder: string) =>
            hashPackageFiles(checkout, folder, hash),
          ),
        )
      ).flat(),
    ];
  }
  const loadTree = async (): Promise<string> =>
    (await git(checkout, ["ls-tree", "-r", "-z", revision, "--", ...selected]))
      .split("\0")
      .filter(
        (record: string): boolean =>
          record !== "" &&
          isPackageRuntimeFile(record.slice(record.indexOf("\t") + 1)),
      )
      .join("\0");
  const [trees, rawDiff, rawOthers]: readonly [string, string, string] =
    await Promise.all([
      readTree === undefined
        ? loadTree()
        : readTree(checkout, revision, selected, loadTree),
      git(checkout, [
        "diff",
        "--name-only",
        "--no-renames",
        "-z",
        revision,
        "--",
        ...selected,
      ]),
      git(checkout, [
        "ls-files",
        "-z",
        "--others",
        "--exclude-standard",
        "--",
        ...selected,
      ]),
    ]);
  const changed: string[] = [
    ...new Set([...rawDiff.split("\0"), ...rawOthers.split("\0")]),
  ]
    .filter(
      (file: string): boolean => file !== "" && isPackageRuntimeFile(file),
    )
    .sort(AutoMovieGeometryText.compareCodeUnits);
  return [trees, await hashChanges(checkout, changed, hash)];
}

/** Read Git's root-relative data asynchronously without shell path interpolation. */
function git(checkout: string, args: readonly string[]): Promise<string> {
  return new Promise<string>((resolve, reject): void => {
    execFile(
      "git",
      ["--literal-pathspecs", "-C", checkout, ...args],
      {
        encoding: "utf8",
        // The identity needs the whole listing, whatever the checkout's size.
        maxBuffer: Number.POSITIVE_INFINITY,
        windowsHide: true,
      },
      (error: Error | null, stdout: string): void => {
        if (error !== null) reject(error);
        else resolve(stdout);
      },
    );
  });
}
