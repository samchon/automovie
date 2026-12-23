/** Write a size in megabytes of 1,000,000 bytes, or that there is no limit. */
export function formatCacheBytes(bytes: number | null): string {
  return bytes === null
    ? "no limit"
    : `${(bytes / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1 })} MB`;
}
