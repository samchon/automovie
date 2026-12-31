import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { sqrtMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction";
import { upperSum } from "../shape-separation/upperSum";
import type { IProjectedMeshErrorCertificate } from "./IProjectedMeshErrorCertificate";
import type { IProjectedMeshErrorView } from "./IProjectedMeshErrorView";

/** Resolve an inclusive pixel limit without rounding depth ratios or lens headroom. */
export function resolveProjectedMeshError(
  geometry: number,
  deformation: number,
  lens: number,
  view: IProjectedMeshErrorView,
): IProjectedMeshErrorCertificate {
  const perspective: boolean = view.projection === "perspective";
  const grid: bigint[] = finiteBinary64Grid([
    1, geometry, deformation, Math.abs(view.focalLengthX), Math.abs(view.focalLengthY),
    perspective ? view.minDepth! : 1,
    perspective ? view.maxExtentX! : 0,
    perspective ? view.maxExtentY! : 0,
    view.maxPixelError, lens,
  ]);
  const unit: bigint = grid[0]!;
  const error: bigint = grid[1]! + grid[2]!;
  const z: bigint = grid[5]!;
  // In grid units f * e * (z + extent) / z² has one length factor left.
  // Setting depth to one and extent to zero also gives the orthographic law.
  const x: bigint = grid[3]! * error * (z + grid[6]!);
  const y: bigint = grid[4]! * error * (z + grid[7]!);
  const square: bigint = x * x + y * y;
  const remaining: bigint = (grid[8]! - grid[9]!) * z * z;
  const certified: boolean = remaining >= 0n && square <= remaining * remaining;
  const denominator: bigint = unit * z * z;
  const radius: number = sqrtMotionKeyFraction({
    numerator: square, denominator: denominator * denominator,
  }, 1);
  const bound: number = upperSum(radius, lens);
  return {
    certified,
    reason: certified ? "certified" : "pixel_error_exceeded",
    // If two outward roundings cross an admitted limit, the exact comparison
    // above proves the limit itself is the tighter binary64 enclosure.
    pixelError: certified ? Math.min(view.maxPixelError, bound) : bound,
    pixelErrorX: roundMotionKeyFraction({ numerator: x, denominator }, 1),
    pixelErrorY: roundMotionKeyFraction({ numerator: y, denominator }, 1),
  };
}
