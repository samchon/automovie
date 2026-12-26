/**
 * Take the files of one share, such as `1/2`, or all of them without a share.
 *
 * The files are dealt in turn, so the shares of one count hold each file once.
 */
export function takeShard(files: readonly string[], shard: string | undefined): string[] {
  if (shard === undefined) return [...files];
  const [index, count]: number[] = /^\d+\/\d+$/u.test(shard) ? shard.split("/").map(Number) : [];
  if (!index || !count || index > count)
    throw new Error(`Expected a share of the files such as 1/2, not ${shard}.`);
  return files.filter((_: string, i: number): boolean => i % count === index - 1);
}
