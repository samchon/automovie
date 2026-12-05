import type {
  IAutoMovieContactReceipt,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Find the first causal fault in a contact receipt, or null for admitted data.
 *
 * Times are nonnegative film seconds, and samples occur within their episode
 * in nondecreasing order. The reader owns its archive bounds, further identity
 * constraints and diagnostic text.
 */
export function contactReceiptFault(
  receipt: IAutoMovieContactReceipt,
): ContactReceiptFault | null {
  if (
    !receipt.id.trim() ||
    !contactSideNamed(receipt.a) ||
    !contactSideNamed(receipt.b)
  )
    return "identity";
  if (
    receipt.start < 0 ||
    receipt.end < receipt.start ||
    contactGeometryFault(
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
  if (receipt.impulse === null || receipt.impulse < 0) return "solver-impulse";

  let previous: number = receipt.start;
  for (const sample of receipt.samples ?? []) {
    if (
      sample.start < previous ||
      sample.start > receipt.end ||
      sample.end <= sample.start ||
      sample.impulse < 0 ||
      (sample.appliedImpulse !== undefined &&
        (sample.appliedImpulse.a < 0 || sample.appliedImpulse.b < 0)) ||
      (sample.compliant !== undefined &&
        (offUnit(sample.compliant.normal) ||
          sample.compliant.separation > 0 ||
          sample.compliant.appliedImpulse.a < 0 ||
          sample.compliant.appliedImpulse.b < 0)) ||
      contactGeometryFault(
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

/** The first failing requirement of a contact receipt. */
type ContactReceiptFault =
  | "identity"
  | "episode"
  | "geometric-impulse"
  | "geometric-samples"
  | "solver-impulse"
  | "sample";

/** Unit-normal tolerance shared by the live solver and archive readers. */
const NORMAL_TOLERANCE: number = 1e-5;

/** Whether a collider side names its body, segment, shape and material. */
function contactSideNamed(side: IAutoMovieContactReceipt["a"]): boolean {
  return (
    side.body.trim().length > 0 &&
    side.bone.trim().length > 0 &&
    side.shape.trim().length > 0 &&
    side.material.trim().length > 0
  );
}

/** Whether a normal's length leaves the unit tolerance. */
function offUnit(normal: IAutoMovieVector3): boolean {
  return Math.abs(Math.hypot(normal.x, normal.y, normal.z) - 1) > NORMAL_TOLERANCE;
}

/**
 * Whether contact geometry breaks its domain: a unit normal, a closed or
 * penetrating signed separation and a nonnegative material compression.
 */
function contactGeometryFault(
  normal: IAutoMovieVector3,
  separation: number,
  compression: number,
): boolean {
  return offUnit(normal) || separation > 0 || compression < 0;
}
