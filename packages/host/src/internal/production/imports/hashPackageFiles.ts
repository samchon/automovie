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
  let files: Dirent[];
  try {
    files = await fs.readdir(path.join(root, folder), { withFileTypes: true });
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return [];
    throw error;
  }
  files.sort((a: Dirent, b: Dirent): number =>
    AutoMovieGeometryText.compareCodeUnits(a.name, b.name),
  );
  const rows: (readonly [string, string | null])[] = [];
  for (const file of files) {
    if (file.name === ".git" || file.name === "node_modules") continue;
    const relative: string = path.posix.join(folder, file.name);
    if (file.isDirectory())
      rows.push(...(await hashPackageFiles(root, relative, hash, accepts)));
    else if (
      file.isFile() &&
      isPackageRuntimeFile(relative) &&
      (accepts === undefined || accepts(relative))
    )
      rows.push([relative, await hash(path.join(root, relative))]);
  }
  return rows;
}
