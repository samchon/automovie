import type { BigIntStats } from "node:fs";
import * as fs from "node:fs/promises";

import { hashFileContents } from "../../file/internal/hashFileContents";

/*
 * Reuse a media digest within one verification while the file identity is
 * unchanged.
 */
export function createProductionCheckMediaHash(): (
  file: string,
) => Promise<string> {
  const cache: Map<string, ICreateProductionCheckMediaHashCacheEntry> =
    new Map();
  return async (file: string): Promise<string> => {
    const before: string = await fingerprint(file);
    const retained: ICreateProductionCheckMediaHashRetained | undefined =
      cache.get(file);
    if (retained?.stamp === before) return retained.digest;
    const digest: string = await hashFileContents(file);
    if ((await fingerprint(file)) !== before)
      throw new Error(
        `The media file changed while verifying its bytes: ${file}. Run check again.`,
      );
    cache.set(file, { stamp: before, digest });
    return digest;
  };
}

async function fingerprint(file: string): Promise<string> {
  const info: BigIntStats = await fs.stat(file, { bigint: true });
  return `${info.dev}:${info.ino}:${info.size}:${info.mtimeNs}:${info.ctimeNs}`;
}

interface ICreateProductionCheckMediaHashCacheEntry {
  stamp: string;
  digest: string;
}

interface ICreateProductionCheckMediaHashRetained {
  stamp: string;
  digest: string;
}
