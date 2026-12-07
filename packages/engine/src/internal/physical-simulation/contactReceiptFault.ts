import type { IAutoMovieContactReceipt } from "@automovie/interface";

import type { ContactReceiptFaultKind } from "./ContactReceiptFaultKind";
import { contactGeometryFault } from "./contactGeometryFault";
import { contactSideNamed } from "./contactSideNamed";
import { offReceiptFaultUnit } from "./offReceiptFaultUnit";

/**
 * Find the first causal fault in a contact receipt, or null for admitted data.
 *
 * Times are nonnegative film seconds, and samples occur within their episode
 * in nondecreasing order. The reader owns its archive bounds, further identity
 * constraints and diagnostic text.
 */
export function contactReceiptFault(
  receipt: IAutoMovieContactReceipt,
): ContactReceiptFaultKind | null {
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
        (offReceiptFaultUnit(sample.compliant.normal) ||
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
