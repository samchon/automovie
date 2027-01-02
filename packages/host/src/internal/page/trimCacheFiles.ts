import { readErrorCode } from "../file/readErrorCode";

/** Keep busy files in the byte count while visiting the oldest candidates first. */
export async function trimCacheFiles(
  files: { readonly file: string; readonly size: number; readonly at: number }[],
  limit: number,
  remove: (file: string) => Promise<void> | Promise<boolean | undefined>,
): Promise<number> {
  let sum: number = files.reduce((total, { size }): number => total + size, 0);
  if (sum <= limit) return sum;
  for (const { file, size } of files.sort((a, b): number => a.at - b.at)) {
    if (sum <= 0.8 * limit) break;
    try {
      if (await remove(file) === false) continue;
    } catch (error) {
      const code: string | undefined = readErrorCode(error);
      if (code === "EBUSY" || code === "EPERM" || code === "EACCES") continue;
      if (code !== "ENOENT") throw error;
    }
    sum -= size;
  }
  return sum;
}
