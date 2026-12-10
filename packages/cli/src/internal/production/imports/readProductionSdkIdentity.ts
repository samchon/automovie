import { AutoMovieEngineText } from "@automovie/engine";
import { execFileSync } from "node:child_process";
import { existsSync, type Dirent } from "node:fs";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import { hashPresentFile } from "../../file/hashPresentFile";
import { hashText } from "../../file/hashText";
import { readProductionSdkPackages } from "./readProductionSdkPackages";

/** Identify the installed SDK and the current source of linked workspace packages. */
export async function readProductionSdkIdentity(root: string): Promise<string> {
  const packages: Awaited<ReturnType<typeof readProductionSdkPackages>> =
    await readProductionSdkPackages(root);
  const checkouts: Map<string, string[]> = new Map();
  const unversioned: string[] = [];
  for (const { folder } of packages) {
    if (folder.split(path.sep).includes("node_modules")) continue;
    const checkout: string | null = findCheckout(folder);
    if (checkout === null) unversioned.push(folder);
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
      packages.map(({ signature, manifest }) => [signature, hashText(manifest)]),
      await Promise.all(
        [...checkouts].map(([checkout, folders]) =>
          readCheckout(checkout, folders),
        ),
      ),
      await Promise.all(
        unversioned.map((folder: string) => readLinkedFiles(folder)),
      ),
    ]),
  );
}

/** Find the nearest Git worktree of a resolved link, if there is one. */
function findCheckout(folder: string): string | null {
  for (let current: string = folder; ; current = path.dirname(current)) {
    if (existsSync(path.join(current, ".git"))) return current;
    if (path.dirname(current) === current) return null;
  }
}

/** Read the linked package trees and changes relative to their recorded bytes. */
async function readCheckout(
  checkout: string,
  folders: string[],
): Promise<readonly [string, readonly (readonly [string, string | null])[]]> {
  const selected: string[] = [...folders].sort();
  let revision: string;
  try {
    revision = git(checkout, ["rev-parse", "--verify", "HEAD"]).trim();
  } catch {
    return [
      "unrecorded",
      (await Promise.all(
        selected.map((folder: string) => readLinkedFiles(checkout, folder)),
      )).flat(),
    ];
  }
  const trees: string = selected.includes(".")
    ? git(checkout, ["rev-parse", `${revision}^{tree}`]).trim()
    : git(checkout, ["ls-tree", "-z", revision, "--", ...selected]);
  const changed: string[] = [
    ...new Set([
      ...git(checkout, [
        "diff", "--name-only", "--no-renames", "-z", revision, "--", ...selected,
      ]).split("\0"),
      ...git(checkout, [
        "ls-files", "-z", "--others", "--exclude-standard", "--", ...selected,
      ]).split("\0"),
    ]),
  ]
    .filter((file: string): boolean => file !== "")
    .sort(AutoMovieEngineText.compareCodeUnits);
  return [
    trees,
    await Promise.all(
      changed.map(async (file: string) =>
        [file, await hashPresentFile(path.join(checkout, file))] as const,
      ),
    ),
  ];
}

/** Hash the regular files of a link with no recorded Git revision. */
async function readLinkedFiles(
  root: string,
  folder: string = "",
): Promise<readonly (readonly [string, string | null])[]> {
  const files: Dirent[] = await fs.readdir(path.join(root, folder), {
    withFileTypes: true,
  });
  files.sort((a: Dirent, b: Dirent): number =>
    AutoMovieEngineText.compareCodeUnits(a.name, b.name),
  );
  const rows: (readonly [string, string | null])[] = [];
  for (const file of files) {
    if (file.name === ".git" || file.name === "node_modules") continue;
    const relative: string = path.join(folder, file.name);
    if (file.isDirectory()) rows.push(...(await readLinkedFiles(root, relative)));
    else if (file.isFile())
      rows.push([relative, await hashPresentFile(path.join(root, relative))]);
  }
  return rows;
}

/** Read Git's root-relative data without shell path interpolation. */
function git(checkout: string, args: readonly string[]): string {
  return execFileSync("git", ["--literal-pathspecs", "-C", checkout, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    windowsHide: true,
  });
}
