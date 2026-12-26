import { FILE_LIMIT_MS } from "./FILE_LIMIT_MS.ts";
import type { IIntegrationRun } from "./IIntegrationRun";
import { RUN_LIMIT_MS } from "./RUN_LIMIT_MS.ts";

/**
 * Split the integration suites of each member into runs that end inside the
 * limit of a run, even when every file takes the whole limit of a file.
 *
 * @param members The integration files of each member.
 * @param workers How many files a run plays at a time.
 */
export function planIntegrations(
  members: ReadonlyMap<string, readonly string[]>,
  workers: number,
): IIntegrationRun[] {
  const most: number = workers * Math.floor(RUN_LIMIT_MS / FILE_LIMIT_MS);
  return [...members].flatMap(([member, files]): IIntegrationRun[] => {
    const count: number = Math.ceil(files.length / most);
    return Array.from({ length: count }, (_, i: number): IIntegrationRun =>
      ({ member, shard: `${i + 1}/${count}` }));
  });
}
