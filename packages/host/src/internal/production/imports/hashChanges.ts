import * as path from "node:path";

import type { InstalledFileHash } from "../../file/InstalledFileHash";

/**
 * Keep the listing order when reads finish out of order. Admit at most four
 * files together, and drain that group before returning a failure.
 */
export async function hashChanges(
  checkout: string,
  files: readonly string[],
  hash: InstalledFileHash,
): Promise<readonly (readonly [string, string | null])[]> {
  const rows: (readonly [string, string | null])[] = [];
  for (let start = 0; start < files.length; start += 4) {
    const settled = await Promise.allSettled(
      files.slice(start, start + 4).map(async (file) =>
        [file, await hash(path.join(checkout, file))] as const,
      ),
    );
    for (const row of settled) {
      if (row.status === "rejected") throw row.reason;
      rows.push(row.value);
    }
  }
  return rows;
}
