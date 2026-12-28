import { AutoMovieGeometryText } from "@automovie/geometry";
import type { Dirent } from "node:fs";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { InstalledFileHash } from "../../file/InstalledFileHash";
import { readErrorCode } from "../../file/readErrorCode";
import { isPackageRuntimeFile } from "./isPackageRuntimeFile";

/**
 * Hash the runtime files under one folder of a package or checkout, without the
 * packages installed below it.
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
  await walk(folder);
  return rows;

  /** Every folder writes into the one list, so no row is copied on the way up. */
  async function walk(within: string): Promise<void> {
    for (const file of await listFolder(path.join(root, within))) {
      if (file.name === ".git" || file.name === "node_modules") continue;
      const relative: string = path.posix.join(within, file.name);
      if (file.isDirectory()) await walk(relative);
      else if (
        file.isFile() &&
        isPackageRuntimeFile(relative) &&
        (accepts === undefined || accepts(relative))
      )
        rows.push([relative, await hash(path.join(root, relative))]);
    }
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
