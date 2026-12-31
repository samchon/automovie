// Kept identical to packages/host/src/internal/text/formatCount.ts: each package formats its own counts without a shared runtime dependency.
/**
 * A count followed by its noun in number agreement, as a message prints it:
 * `1 byte`, but `0 bytes` and `2 bytes`.
 *
 * Every noun ingest counts takes a regular plural, so the plural appends `s` to
 * the noun's last word.
 */
export function formatCount(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
