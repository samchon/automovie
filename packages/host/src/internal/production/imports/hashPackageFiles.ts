import { AutoMovieGeometryText } from "@automovie/geometry";
import type { Dirent, Stats } from "node:fs";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { readErrorCode } from "../../file/readErrorCode";
import { isPackageRuntimeFile } from "./isPackageRuntimeFile";

/**
 * Hash the runtime files under one folder of a package or checkout, without the
 * packages installed below it.
 *
 * A link counts as what it names, under the path of the link. A link into a
 * folder that holds it, or into one that links already led through, adds
 * nothing. A link that names nothing keeps its row, with no digest.
 *
 * @param hash Hashes each file.
 * @param accepts Keep only the files it admits, such as one runtime's formats.
 * @returns Paths from the root with forward slashes, and their digests, in one
 *   order on every system.
 */
export async function hashPackageFiles(
  root: string,
  folder: string,
  hash: InstalledFileHash,
  accepts?: (file: string) => boolean,
): Promise<readonly (readonly [string, string | null])[]> {
  const rows: (readonly [string, string | null])[] = [];
  await walk(folder, new Set());
  return rows;

  /**
   * Every folder writes into the one list, so no row is copied on the way up.
   * `linked` holds the real folders that the links on the way here left and
   * entered, so that a ring of links ends.
   */
  async function walk(within: string, linked: ReadonlySet<string>): Promise<void> {
    for (const file of await listFolder(path.join(root, within))) {
      if (file.name === ".git" || file.name === "node_modules") continue;
      const relative: string = path.posix.join(within, file.name);
      let named: Pick<Dirent, "isDirectory" | "isFile"> | null = file;
      if (file.isSymbolicLink()) named = await readTarget(path.join(root, relative));
      if (named?.isDirectory()) {
        if (file.isSymbolicLink()) await follow(relative, linked);
        else await walk(relative, linked);
      } else if (
        (named === null || named.isFile()) &&
        isPackageRuntimeFile(relative) &&
        (accepts === undefined || accepts(relative))
      )
        rows.push([relative, await hash(path.join(root, relative))]);
    }
  }

  async function follow(link: string, linked: ReadonlySet<string>): Promise<void> {
    const target: string = await fs.realpath(path.join(root, link));
    const holder: string = await fs.realpath(path.join(root, path.posix.dirname(link)));
    const inside: string = path.relative(target, holder);
    const holds: boolean =
      inside !== ".." && !inside.startsWith(`..${path.sep}`) && !path.isAbsolute(inside);
    if (!holds && !linked.has(target))
      await walk(link, new Set(linked).add(holder).add(target));
  }
}

/** What a link names, or null when it names nothing. */
async function readTarget(link: string): Promise<Stats | null> {
  try {
    return await fs.stat(link);
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
}

/** The entries of a folder by name, and none of a folder that is not there. */
async function listFolder(folder: string): Promise<Dirent[]> {
  let files: Dirent[];
  try {
    files = await fs.readdir(folder, { withFileTypes: true });
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return [];
    throw error;
  }
  return files.sort((a: Dirent, b: Dirent): number =>
    AutoMovieGeometryText.compareCodeUnits(a.name, b.name),
  );
}
