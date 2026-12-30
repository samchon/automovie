import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Divide a station difference by its positive physical width. */
export function pchipSecant(start: number, end: number, width: number): number {
  const delta: number = end - start;
  // Opposite extreme samples may overflow before division by a wide interval.
  const slope: number = overflowsBinary64(delta)
    ? (end / 2 - start / 2) / (width / 2)
    : delta / width;
  // A narrow interval may still require an unrepresentable derivative.
  if (overflowsBinary64(slope)) throw new Error("Spline secants must be finite");
  return slope;
}
