import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Read the finite metre norm of the same reconstructed witness difference. */
export function segmentResidualDistance(
  x: number,
  y: number,
  z: number,
): number {
  const distance: number = Math.hypot(x, y, z);
  if (overflowsBinary64(distance))
    throw new RangeError(
      "Segment proximity cannot represent its witness distance.",
    );
  return distance;
}
