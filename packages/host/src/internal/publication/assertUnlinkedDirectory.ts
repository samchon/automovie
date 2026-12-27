import type { Stats } from "node:fs";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";

import { readErrorCode } from "../file/readErrorCode";

/**
 * Verify that a publication parent directory has no linked ancestor or
 * directory segment, optionally creating missing unlinked leaf directories.
 *
 * When `root` is supplied and `directory` lies within it, every existing
 * segment below `realpath(root)` is checked with `lstat` and `realpath` before
 * creating any missing segment. Otherwise existing ancestors up to `os.tmpdir()`
 * (or the filesystem root) are checked with `lstat`.
 */
export async function assertUnlinkedDirectory(
  directory: string,
  options: { readonly root?: string; readonly create?: boolean } = {},
): Promise<string> {
  const resolved: string = path.resolve(directory);
  const create: boolean = options.create === true;
  const rootResolved: string | undefined =
    options.root === undefined ? undefined : path.resolve(options.root);
  const relativeToRoot: string | undefined =
    rootResolved === undefined
      ? undefined
      : path.relative(rootResolved, resolved);
  const insideRoot: boolean =
    relativeToRoot !== undefined &&
    relativeToRoot !== ".." &&
    !relativeToRoot.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relativeToRoot);

  if (insideRoot && rootResolved !== undefined && relativeToRoot !== undefined) {
    const realRoot: string = await fs.realpath(rootResolved);
    const parts: string[] =
      relativeToRoot === "" ? [] : relativeToRoot.split(path.sep);
    let current: string = realRoot;
    let missing: boolean = false;
    for (const part of parts) {
      const candidate: string = path.join(current, part);
      if (!missing) {
        const stat: Stats | null = await lstatIfPresent(candidate);
        if (stat === null) {
          missing = true;
          if (!create)
            throw new Error(`Publication parent ${candidate} does not exist.`);
          await mkdirIfAbsent(candidate);
          await assertRealDirectory(candidate);
        } else {
          await assertRealDirectory(candidate, stat);
        }
      } else {
        await mkdirIfAbsent(candidate);
        await assertRealDirectory(candidate);
      }
      current = candidate;
    }
    if (parts.length === 0) await assertRealDirectory(realRoot);
    return current;
  }

  const tempRaw: string = path.resolve(os.tmpdir());
  const tempReal: string = await fs.realpath(tempRaw).catch((): string => tempRaw);
  const missingParts: string[] = [];
  let existing: string = resolved;
  for (;;) {
    const stat: Stats | null = await lstatIfPresent(existing);
    if (stat !== null) {
      assertDirectoryStat(existing, stat);
      break;
    }
    const parent: string = path.dirname(existing);
    if (parent === existing)
      throw new Error(`Publication parent ${resolved} does not exist.`);
    missingParts.unshift(path.basename(existing));
    existing = parent;
  }
  let cursor: string = existing;
  for (;;) {
    if (samePath(cursor, tempRaw) || samePath(cursor, tempReal)) break;
    const stat: Stats = await fs.lstat(cursor);
    assertDirectoryStat(cursor, stat);
    const parent: string = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
  if (missingParts.length > 0) {
    if (!create)
      throw new Error(`Publication parent ${resolved} does not exist.`);
    let current: string = await fs.realpath(existing);
    for (const part of missingParts) {
      current = path.join(current, part);
      await mkdirIfAbsent(current);
      await assertRealDirectory(current);
    }
    return current;
  }
  return fs.realpath(resolved);
}

/** `lstat` that returns `null` only for `ENOENT`. */
async function lstatIfPresent(candidate: string): Promise<Stats | null> {
  try {
    return await fs.lstat(candidate);
  } catch (cause) {
    if (readErrorCode(cause) === "ENOENT") return null;
    throw cause;
  }
}

/** Create one directory, ignoring only a concurrent `EEXIST`. */
async function mkdirIfAbsent(candidate: string): Promise<void> {
  try {
    await fs.mkdir(candidate);
  } catch (cause) {
    if (readErrorCode(cause) !== "EEXIST") throw cause;
  }
}

/** Refuse a non-directory or symbolic link/junction stat. */
function assertDirectoryStat(candidate: string, stat: Stats): void {
  if (stat.isSymbolicLink() || !stat.isDirectory())
    throw new Error(
      `Publication parent ${candidate} is linked or is not a directory.`,
    );
}

/** Refuse a directory segment that is linked, non-directory, or redirected. */
async function assertRealDirectory(
  candidate: string,
  existing?: Stats,
): Promise<void> {
  const stat: Stats = existing ?? (await fs.lstat(candidate));
  assertDirectoryStat(candidate, stat);
  const real: string = await fs.realpath(candidate);
  if (path.relative(candidate, real) !== "")
    throw new Error(
      `Publication parent ${candidate} is linked or is not a directory.`,
    );
}

/** Compare two resolved paths, folding ASCII case on case-insensitive hosts. */
function samePath(left: string, right: string): boolean {
  if (left === right) return true;
  if (process.platform === "win32" || process.platform === "darwin")
    return left.normalize("NFC").toUpperCase() === right.normalize("NFC").toUpperCase();
  return false;
}
