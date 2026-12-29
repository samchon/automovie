import { AutoMovieGeometryText } from "@automovie/geometry";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { InstalledFileHash } from "../file/InstalledFileHash";
import { createInstalledFileHash } from "../file/createInstalledFileHash";

/**
 * Hash every file below a production that a render could read: its code, props
 * and assets, ignored by Git or not. A link is followed once, so an asset kept
 * elsewhere counts by its bytes.
 *
 * Packages are left out, because the SDK identity covers them, and so are the
 * given folders, which hold what the host writes. A given folder that contains
 * the production is not left out.
 *
 * @param root The production's folder.
 * @param outputs Absolute folders the host writes into.
 * @param hash Hashes each file. Whoever lists them again hands the same one.
 * @returns Paths from the root with forward slashes, and their digests, in one
 *   order on every system.
 */
export async function listRenderInputs(
  root: string,
  outputs: readonly string[],
  hash: InstalledFileHash = createInstalledFileHash(),
): Promise<readonly (readonly [file: string, digest: string])[]> {
  // The walk comes from above, so it meets an output at the folder itself. One
  // that holds the production has no name below it, and is never met.
  const skipped: ReadonlySet<string> = new Set(
    outputs.map((folder: string): string =>
      foldCase(path.relative(root, folder).split(path.sep).join("/")),
    ),
  );
  const rows: (readonly [string, string])[] = [];
  const visited: Set<string> = new Set();
  async function walk(folder: string, within: string): Promise<void> {
    const actual: string = await fs.realpath(folder);
    if (visited.has(actual)) return;
    visited.add(actual);
    for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
      const name: string = entry.name;
      if (name === ".git" || name === "node_modules") continue;
      const place: string = within + name;
      if (skipped.has(foldCase(place))) continue;
      const file: string = path.join(folder, name);
      if (entry.isDirectory() || (entry.isSymbolicLink() && (await isFolder(file))))
        await walk(file, `${place}/`);
      else if (entry.isFile() || entry.isSymbolicLink()) {
        const digest: string | null = await hash(file);
        if (digest !== null) rows.push([place, digest]);
      }
    }
  }
  await walk(root, "");
  return rows.sort(
    (a: readonly [string, string], b: readonly [string, string]): number =>
      AutoMovieGeometryText.compareCodeUnits(a[0], b[0]),
  );
}

/** Windows takes two spellings that differ in case for one file. */
function foldCase(place: string): string {
  return process.platform === "win32" ? place.toLowerCase() : place;
}

/** A link without a target is neither a file nor a folder. */
async function isFolder(file: string): Promise<boolean> {
  return fs
    .stat(file)
    .then((state): boolean => state.isDirectory())
    .catch((): boolean => false);
}
