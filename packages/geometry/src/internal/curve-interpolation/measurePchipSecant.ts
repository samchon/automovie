import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/**
 * Divide a station difference by its positive physical width.
 *
 * A secant outside binary64 returns as a signed infinity.
 */
export function measurePchipSecant(start: number, end: number, width: number): number {
  const delta: number = end - start;
  // Opposite extreme samples may overflow before division by a wide interval.
  return overflowsBinary64(delta)
    ? (end / 2 - start / 2) / (width / 2)
    : delta / width;
}
