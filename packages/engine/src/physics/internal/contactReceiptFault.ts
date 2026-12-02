import type {
  IAutoMovieContactReceipt,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Find the first causal fault in a contact receipt, or return null for admitted
 * data. Times are nonnegative film seconds. Samples must occur within their
 * episode, in nondecreasing order. The reader owns its archive bounds,
 * additional identity constraints and diagnostic text.
 * Parameter receipt: Episode with its world-space measurements and completed steps.
 * Returns: The first failing contact requirement, or null when all pass.
 */
export function contactReceiptFault(
  receipt: IAutoMovieContactReceipt,
): ContactReceiptFault | null {
  if (
    (receipt.source !== "solver" && receipt.source !== "geometric") ||
    !receipt.id.trim() ||
    !contactSideNamed(receipt.a) ||
    !contactSideNamed(receipt.b)
  )
    return "identity";
  if (
    !Number.isFinite(receipt.start) ||
    !Number.isFinite(receipt.end) ||
    receipt.start < 0 ||
    receipt.end < receipt.start ||
    !finitePoint(receipt.point) ||
    !contactGeometryValid(
      receipt.normal,
      receipt.separation,
      receipt.compression,
    )
  )
    return "episode";

  if (receipt.source === "geometric") {
    if (receipt.impulse !== null) return "geometric-impulse";
    return (receipt.samples?.length ?? 0) > 0 ? "geometric-samples" : null;
  }
  if (receipt.impulse === null || !nonnegative(receipt.impulse))
    return "solver-impulse";

  let previous: number = receipt.start;
  for (const sample of receipt.samples ?? []) {
    if (
      !Number.isFinite(sample.start) ||
      !Number.isFinite(sample.end) ||
      sample.start < previous ||
      sample.start > receipt.end ||
      sample.end <= sample.start ||
      !nonnegative(sample.impulse) ||
      !finitePoint(sample.point) ||
      (sample.appliedImpulse !== undefined &&
        (!nonnegative(sample.appliedImpulse.a) ||
          !nonnegative(sample.appliedImpulse.b))) ||
      (sample.compliant !== undefined &&
        (!finitePoint(sample.compliant.point) ||
          !unitNormal(sample.compliant.normal) ||
          !Number.isFinite(sample.compliant.separation) ||
          sample.compliant.separation > 0 ||
          !nonnegative(sample.compliant.appliedImpulse.a) ||
          !nonnegative(sample.compliant.appliedImpulse.b))) ||
      !contactGeometryValid(
        sample.normal,
        sample.separation,
        sample.compression,
      )
    )
      return "sample";
    previous = sample.start;
  }
  return null;
}

/*
 * First intrinsic failure in the identity, episode, authority or sample data.
 */
type ContactReceiptFault =
  | "identity"
  | "episode"
  | "geometric-impulse"
  | "geometric-samples"
  | "solver-impulse"
  | "sample";

/*
 * Unit-normal tolerance shared by the live solver and archive readers.
 */
const NORMAL_TOLERANCE: number = 1e-5;

/*
 * A collider side names its body, segment, shape and material.
 */
function contactSideNamed(side: IAutoMovieContactReceipt["a"]): boolean {
  return (
    side.body.trim().length > 0 &&
    side.bone.trim().length > 0 &&
    side.shape.trim().length > 0 &&
    side.material.trim().length > 0
  );
}

function finitePoint(point: IAutoMovieVector3): boolean {
  return (
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    Number.isFinite(point.z)
  );
}

function nonnegative(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

function unitNormal(normal: IAutoMovieVector3): boolean {
  return Math.abs(Math.hypot(normal.x, normal.y, normal.z) - 1) <= NORMAL_TOLERANCE;
}

/*
 * A contact uses a unit normal, a closed or penetrating signed separation and a
 * nonnegative material compression.
 */
function contactGeometryValid(
  normal: IAutoMovieVector3,
  separation: number,
  compression: number,
): boolean {
  return (
    unitNormal(normal) &&
    Number.isFinite(separation) &&
    separation <= 0 &&
    nonnegative(compression)
  );
}
