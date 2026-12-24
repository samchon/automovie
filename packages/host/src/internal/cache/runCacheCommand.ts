import { parseHostOptions } from "../command/parseHostOptions";
import type { IPageArchiveStore } from "../page/IPageArchiveStore";
import type { IPageArchiveTrim } from "../page/IPageArchiveTrim";
import { listPageArchives } from "../page/listPageArchives";
import { readHeldPageArchives } from "../page/readHeldPageArchives";
import { readPageArchiveLimit } from "../page/readPageArchiveLimit";
import { trimPageArchives } from "../page/trimPageArchives";
import type { IStorageLimit } from "../production/IStorageLimit";
import { CACHE_OPTIONS } from "./CACHE_OPTIONS";
import { formatCacheBytes } from "./formatCacheBytes";

/**
 * Run `automovie cache`.
 *
 * @returns The report to print.
 * @throws When both operations are asked for.
 */
export async function runCacheCommand(
  root: string,
  args: readonly string[],
): Promise<string> {
  const given: ReadonlyMap<string, readonly string[]> = parseHostOptions(
    "cache",
    args,
    CACHE_OPTIONS,
  );
  if (given.has("trim") && given.has("empty"))
    throw new Error("cache takes --trim or --empty, not both.");
  const limit: IStorageLimit = readPageArchiveLimit(root);
  const lines: string[] = [];
  if (given.size > 0) {
    const trim: IPageArchiveTrim = await trimPageArchives(
      root,
      given.has("empty") ? { maximumBytes: 0, maximumDays: 0 } : limit,
    );
    lines.push(
      `Dropped ${trim.dropped.length} archives and ${trim.leftovers} leftover files, ${formatCacheBytes(trim.freed)}.`,
    );
    if (trim.inUse.length > 0)
      lines.push(`Kept ${trim.inUse.length} archives that are in use.`);
  }

  const { archives, leftovers }: IPageArchiveStore = await listPageArchives(
    root,
  );
  const held: ReadonlySet<string> = await readHeldPageArchives(root);
  let total: number = 0;
  for (const { file, producer, version, bytes, usedAt } of archives) {
    total += bytes;
    lines.push(
      `${new Date(usedAt).toISOString().slice(0, 10)}  ${formatCacheBytes(bytes).padStart(10)}  ${producer}${version === null ? "" : ` ${version}`}${held.has(file) ? "  in use" : ""}  ${file}`,
    );
  }
  lines.push(
    `${archives.length} archives, ${formatCacheBytes(total)}. Limit: ${formatCacheBytes(limit.maximumBytes)}, ${limit.maximumDays === null ? "any age" : `${limit.maximumDays} days since the last use`}.`,
  );
  if (leftovers.length > 0)
    lines.push(
      `${leftovers.length} leftover files of stopped preparations, ${formatCacheBytes(leftovers.reduce((sum: number, { bytes }): number => sum + bytes, 0))}. --trim removes them.`,
    );
  return lines.join("\n");
}
