import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Read the finite metre norm of the same reconstructed witness difference. */
export function segmentResidualDistance(
  x: number,
  y: number,
  z: number,
): number {
  const distance: number = hypotBinary64(x, y, z);
  if (overflowsBinary64(distance))
    throw new RangeError(
      "Segment proximity cannot represent its witness distance.",
    );
  return distance;
}
